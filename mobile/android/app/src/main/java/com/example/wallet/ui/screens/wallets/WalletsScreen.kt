package com.example.wallet.ui.screens.wallets

import androidx.compose.material3.OutlinedButton
import com.example.wallet.ui.screens.transactions.IsoDatePickerDialog
import com.example.wallet.data.model.CardReminder
import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CreditCard
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.wallet.core.WalletIcons
import com.example.wallet.core.WalletPhoto
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import com.example.wallet.core.formatDisplayDate
import com.example.wallet.core.formatMoney
import com.example.wallet.core.toMonthString
import com.example.wallet.data.analytics.CreditCardSummary
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.WalletSummary
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.AnimatedMoneyText
import com.example.wallet.ui.components.AnimatedProgressBar
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.EmptyStateView
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MonthSwitcherBar
import com.example.wallet.ui.components.WalletIconBadge
import com.example.wallet.ui.theme.WalletThemeTokens
import java.time.YearMonth
import kotlin.math.abs
import kotlin.math.roundToInt

@Composable
fun WalletsScreen(
    state: WalletUiState,
    onCreditCardMonthChange: (YearMonth) -> Unit,
    onSaveWallet: (
        editingSummary: WalletSummary?,
        name: String,
        openingAmount: Long,
        openingAmountModified: Boolean,
        walletType: String,
        creditLimit: Long?,
        reminder: CardReminder?,
        includeInTotal: Boolean,
        icon: String,
        onComplete: () -> Unit,
    ) -> Unit,
    onDeleteWallet: (Long) -> Unit,
) {
    var activeTab by rememberSaveable { mutableIntStateOf(0) }
    var showWalletSheet by remember { mutableStateOf(false) }
    var editingWallet by remember { mutableStateOf<WalletSummary?>(null) }
    var pendingDeleteWallet by remember { mutableStateOf<WalletSummary?>(null) }

    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Column {
                Text("Ví & Thẻ", style = MaterialTheme.typography.titleLarge)
                Text(
                    "Quản lý số dư và hạn mức thẻ",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Button(
                onClick = {
                    editingWallet = null
                    showWalletSheet = true
                },
                shape = RoundedCornerShape(12.dp),
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
            ) {
                Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(4.dp))
                Text("Thêm ví")
            }
        }

        SingleChoiceSegmentedButtonRow(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp),
        ) {
            SegmentedButton(
                selected = activeTab == 0,
                onClick = { activeTab = 0 },
                shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2),
                label = { Text("Ví của tôi (${state.walletSummaries.size})") },
            )
            SegmentedButton(
                selected = activeTab == 1,
                onClick = { activeTab = 1 },
                shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2),
                label = { Text("Thẻ tín dụng (${state.creditCardSummaries.size})") },
            )
        }

        Spacer(Modifier.height(14.dp))

        AnimatedContent(targetState = activeTab, label = "walletsTab") { tab ->
            if (tab == 0) {
                WalletListTab(
                    state = state,
                    onAddWallet = {
                        editingWallet = null
                        showWalletSheet = true
                    },
                    onEditWallet = { summary ->
                        editingWallet = summary
                        showWalletSheet = true
                    },
                    onDeleteWallet = { summary -> pendingDeleteWallet = summary },
                )
            } else {
                CreditCardsTab(
                    state = state,
                    onMonthChange = onCreditCardMonthChange,
                )
            }
        }
    }

    if (showWalletSheet) {
        WalletFormSheet(
            editingSummary = editingWallet,
            mutating = state.mutating,
            onSave = { name, amount, modified, type, creditLimit, reminder, includeInTotal, icon ->
                onSaveWallet(editingWallet, name, amount, modified, type, creditLimit, reminder, includeInTotal, icon) {
                    showWalletSheet = false
                }
            },
            onDismiss = { showWalletSheet = false },
        )
    }

    pendingDeleteWallet?.let { summary ->
        ConfirmActionDialog(
            title = "Xóa ví \"${summary.wallet.name}\"?",
            message = "Xóa ví sẽ xóa toàn bộ giao dịch thuộc ví này. Các giao dịch chuyển tiền liên quan cũng bị xóa ở ví còn lại và số dư được điều chỉnh.",
            confirmLabel = "Xóa ví",
            destructive = true,
            onConfirm = { onDeleteWallet(summary.wallet.id) },
            onDismiss = { pendingDeleteWallet = null },
        )
    }
}

@Composable
private fun WalletListTab(
    state: WalletUiState,
    onAddWallet: () -> Unit,
    onEditWallet: (WalletSummary) -> Unit,
    onDeleteWallet: (WalletSummary) -> Unit,
) {
    val semantic = WalletThemeTokens.colors

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            MinimalCard(
                containerColor = semantic.heroCardBg,
                borderColor = semantic.heroCardBg,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    "Tổng tài sản (ví tính vào tổng)",
                    style = MaterialTheme.typography.bodySmall,
                    color = semantic.heroCardContent.copy(alpha = 0.72f),
                )
                Spacer(Modifier.height(6.dp))
                AnimatedMoneyText(
                    amount = state.totalBalance,
                    style = MaterialTheme.typography.headlineMedium,
                    color = semantic.heroCardContent,
                )
            }
        }

        if (state.walletSummaries.isEmpty()) {
            item {
                EmptyStateView(
                    title = "Chưa có ví nào",
                    subtitle = "Tạo ví tiền mặt, ngân hàng hoặc thẻ tín dụng để bắt đầu theo dõi số dư.",
                    icon = Icons.Rounded.AccountBalanceWallet,
                    actionLabel = "Thêm ví đầu tiên",
                    onAction = onAddWallet,
                )
            }
        } else {
            items(state.walletSummaries, key = { it.wallet.id }) { summary ->
                val wallet = summary.wallet
                val typeLabel = when (wallet.walletType) {
                    "bank" -> "Ngân hàng"
                    "credit_card" -> "Thẻ tín dụng"
                    else -> "Tiền mặt"
                }

                MinimalCard(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = { onEditWallet(summary) },
                    contentPadding = 16.dp,
                    cornerRadius = 18.dp,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        WalletIconBadge(wallet.icon, size = 44.dp)
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                Text(
                                    wallet.name,
                                    style = MaterialTheme.typography.titleMedium,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Surface(
                                    shape = RoundedCornerShape(6.dp),
                                    color = MaterialTheme.colorScheme.surfaceVariant,
                                ) {
                                    Text(
                                        typeLabel,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                                    )
                                }
                            }
                            Text(
                                "Ban đầu: ${formatMoney(summary.initialAmount)}${if (!wallet.includeInTotal) " · Không tính tổng" else ""}",
                                style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"),
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text(
                                formatMoney(summary.currentBalance),
                                style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = "tnum"),
                                color = if (summary.currentBalance < 0) semantic.expense else MaterialTheme.colorScheme.onSurface,
                            )
                            Row {
                                IconButton(onClick = { onEditWallet(summary) }, modifier = Modifier.size(30.dp)) {
                                    Icon(Icons.Rounded.Edit, contentDescription = tr("Sửa"), modifier = Modifier.size(16.dp))
                                }
                                IconButton(onClick = { onDeleteWallet(summary) }, modifier = Modifier.size(30.dp)) {
                                    Icon(
                                        Icons.Rounded.DeleteOutline,
                                        contentDescription = tr("Xóa"),
                                        tint = semantic.expense,
                                        modifier = Modifier.size(16.dp),
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CreditCardsTab(
    state: WalletUiState,
    onMonthChange: (YearMonth) -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    val cards = state.creditCardSummaries
    val monthStr = state.creditCardMonth.toMonthString()

    val monthCardTxs = remember(cards, monthStr) {
        cards.flatMap { card ->
            card.cardTransactions.filter { it.date.startsWith(monthStr) }
        }.sortedWith(compareByDescending<Transaction> { it.date }.thenByDescending { it.id })
    }

    val totalExpense = cards.sumOf { it.monthlyExpense }
    val totalIncome = cards.sumOf { it.monthlyIncome }
    val totalUsed = cards.sumOf { it.used }
    val allHaveLimits = cards.isNotEmpty() && cards.all { it.creditLimit != null }
    val totalAvailable = cards.sumOf { it.available ?: 0.0 }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Thống kê thẻ", style = MaterialTheme.typography.titleMedium)
                MonthSwitcherBar(month = state.creditCardMonth, onMonthChange = onMonthChange)
            }
        }

        if (cards.isEmpty()) {
            item {
                EmptyStateView(
                    title = "Chưa có thẻ tín dụng",
                    subtitle = "Thêm ví có loại \"Thẻ tín dụng\" để theo dõi dư nợ và hạn mức.",
                    icon = Icons.Rounded.CreditCard,
                )
            }
        } else {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                        CardStatTile("Chi trong tháng", formatMoney(totalExpense), semantic.expense, Modifier.weight(1f))
                        CardStatTile("Thu / hoàn tiền", formatMoney(totalIncome), semantic.income, Modifier.weight(1f))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                        CardStatTile("Dư nợ ước tính", formatMoney(totalUsed), MaterialTheme.colorScheme.primary, Modifier.weight(1f))
                        CardStatTile(
                            "Hạn mức còn lại",
                            if (allHaveLimits) formatMoney(totalAvailable) else "Chưa đủ dữ liệu",
                            if (totalAvailable < 0) semantic.expense else semantic.income,
                            Modifier.weight(1f),
                        )
                    }
                }
            }

            items(cards, key = { it.wallet.id }) { summary ->
                CreditCardOverviewCard(summary)
            }

            item {
                Text("Giao dịch thẻ trong tháng", style = MaterialTheme.typography.titleMedium)
            }

            if (monthCardTxs.isEmpty()) {
                item {
                    MinimalCard(modifier = Modifier.fillMaxWidth()) {
                        Text(
                            "Chưa có giao dịch thẻ trong tháng này.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            } else {
                items(monthCardTxs, key = { it.id }) { tx ->
                    val isDebit = if (tx.isTransfer) tx.transferDirection == "out" else tx.effectiveType == "expense"
                    val label = when {
                        tx.isTransfer && tx.transferDirection == "in" -> "Thanh toán thẻ"
                        tx.isTransfer -> "Chuyển từ thẻ"
                        tx.effectiveType == "income" -> "Thu / hoàn tiền"
                        else -> tx.category?.name ?: "Chi tiêu"
                    }
                    MinimalCard(modifier = Modifier.fillMaxWidth(), cornerRadius = 16.dp, contentPadding = 14.dp) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text(label, style = MaterialTheme.typography.titleMedium)
                                Text(
                                    "${tx.transactionCode ?: "Chưa có mã"} · ${formatDisplayDate(tx.date)} · ${tx.wallet?.name ?: ""}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                                if (tx.note.isNotBlank()) {
                                    Text(
                                        tx.note,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                            Text(
                                "${if (isDebit) "−" else "+"}${formatMoney(tx.amount)}",
                                style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = "tnum"),
                                color = if (isDebit) semantic.expense else semantic.income,
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CardStatTile(
    label: String,
    value: String,
    color: androidx.compose.ui.graphics.Color,
    modifier: Modifier = Modifier,
) {
    MinimalCard(modifier = modifier, contentPadding = 14.dp, cornerRadius = 16.dp) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(6.dp))
        Text(
            value,
            style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = "tnum"),
            color = color,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun CreditCardOverviewCard(summary: CreditCardSummary) {
    val semantic = WalletThemeTokens.colors
    val overLimit = summary.available != null && summary.available < 0

    MinimalCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            WalletIconBadge(summary.wallet.icon, size = 42.dp)
            Column(modifier = Modifier.weight(1f)) {
                Text(summary.wallet.name, style = MaterialTheme.typography.titleMedium)
                Text("Thẻ tín dụng", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            if (overLimit) {
                Surface(shape = RoundedCornerShape(8.dp), color = semantic.expenseSoft) {
                    Text(
                        "Vượt hạn mức",
                        style = MaterialTheme.typography.labelSmall,
                        color = semantic.expense,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                }
            }
        }

        Spacer(Modifier.height(14.dp))

        if (summary.creditLimit == null) {
            Text(
                "Chưa thiết lập hạn mức cho thẻ này.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        } else {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(
                    "Dư nợ: ${formatMoney(summary.used)}",
                    style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"),
                    color = if (overLimit) semantic.expense else MaterialTheme.colorScheme.onSurface,
                )
                Text(
                    "Hạn mức: ${formatMoney(summary.creditLimit)}",
                    style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Spacer(Modifier.height(8.dp))
            val avail = summary.available
            val isOverLimit = avail != null && avail < 0.0
            AnimatedProgressBar(
                progress = (summary.usedPercent / 100.0).toFloat(),
                color = if (isOverLimit) semantic.expense else MaterialTheme.colorScheme.primary,
            )
            Spacer(Modifier.height(6.dp))
            Text(
                if (avail != null && avail < 0.0) "Vượt ${formatMoney(abs(avail))}"
                else "Còn ${formatMoney(avail ?: 0.0)} (${summary.usedPercent.roundToInt()}% đã dùng)",
                style = MaterialTheme.typography.labelSmall.copy(fontFeatureSettings = "tnum"),
                color = if (isOverLimit) semantic.expense else MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        Spacer(Modifier.height(12.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            MiniCardValue("Chi tháng", formatMoney(summary.monthlyExpense), semantic.expense, Modifier.weight(1f))
            MiniCardValue("Hoàn tiền", formatMoney(summary.monthlyIncome), semantic.income, Modifier.weight(1f))
            MiniCardValue("Thanh toán", formatMoney(summary.monthlyPayments), MaterialTheme.colorScheme.primary, Modifier.weight(1f))
        }
    }
}

@Composable
private fun MiniCardValue(
    label: String,
    value: String,
    color: androidx.compose.ui.graphics.Color,
    modifier: Modifier = Modifier,
) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(12.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f),
    ) {
        Column(modifier = Modifier.padding(10.dp)) {
            Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(2.dp))
            Text(
                value,
                style = MaterialTheme.typography.labelMedium.copy(fontFeatureSettings = "tnum"),
                color = color,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun WalletFormSheet(
    editingSummary: WalletSummary?,
    mutating: Boolean,
    onSave: (
        name: String,
        openingAmount: Long,
        openingAmountModified: Boolean,
        walletType: String,
        creditLimit: Long?,
        reminder: CardReminder?,
        includeInTotal: Boolean,
        icon: String,
    ) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val initialAmountStr = editingSummary?.initialAmount?.toLong()?.toString() ?: ""

    var name by remember { mutableStateOf(editingSummary?.wallet?.name ?: "") }
    var amountText by remember { mutableStateOf(initialAmountStr) }
    var walletType by remember { mutableStateOf(editingSummary?.wallet?.walletType ?: "cash") }
    var creditLimitText by remember {
        mutableStateOf(editingSummary?.wallet?.creditLimit?.toLong()?.toString() ?: "")
    }
    val current = editingSummary?.wallet?.cardReminder
    var enabled by remember { mutableStateOf(current != null) }
    var due by remember { mutableStateOf(current?.due.orEmpty()) }
    var lead by remember { mutableStateOf(current?.lead?.toString() ?: "3") }
    var expected by remember { mutableStateOf(current?.amount?.takeIf { it > 0 }?.toString().orEmpty()) }
    var showDate by remember { mutableStateOf(false) }
    val reminding = walletType == "credit_card" && enabled
    var includeInTotal by remember { mutableStateOf(editingSummary?.wallet?.includeInTotal ?: true) }
    var selectedIcon by remember {
        mutableStateOf(editingSummary?.wallet?.icon ?: WalletIcons.options.first().fileName)
    }
    var formError by remember { mutableStateOf<String?>(null) }
    val resolver = LocalContext.current.contentResolver
    val scope = rememberCoroutineScope()
    var processing by remember { mutableStateOf(false) }
    val pickPhoto = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) scope.launch {
            processing = true
            val photo = withContext(Dispatchers.IO) { runCatching { WalletPhoto.create(resolver, uri) }.getOrNull() }
            if (photo == null) formError = "Không đọc được ảnh. Hãy chọn ảnh khác."
            else {
                selectedIcon = photo
                formError = null
            }
            processing = false
        }
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surface,
        shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(
                if (editingSummary == null) "Thêm ví mới" else "Sửa thông tin ví",
                style = MaterialTheme.typography.headlineSmall,
            )

            if (!formError.isNullOrBlank()) {
                Text(formError!!, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
            }

            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text("Tên ví") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = WalletThemeTokens.colors.border),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = amountText,
                onValueChange = { amountText = it.filter(Char::isDigit) },
                label = { Text("Số tiền ban đầu (VNĐ)") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = WalletThemeTokens.colors.border),
                modifier = Modifier.fillMaxWidth(),
            )

            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Loại ví", style = MaterialTheme.typography.labelLarge)
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    listOf("cash" to "Tiền mặt", "bank" to "Ngân hàng", "credit_card" to "Thẻ tín dụng").forEach { (type, label) ->
                        FilterChip(
                            selected = walletType == type,
                            onClick = { walletType = type },
                            label = { Text(label) },
                        )
                    }
                }
            }

            if (walletType == "credit_card") {
                OutlinedTextField(
                    value = creditLimitText,
                    onValueChange = { creditLimitText = it.filter(Char::isDigit) },
                    label = { Text("Hạn mức thẻ tín dụng (VNĐ)") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    shape = RoundedCornerShape(14.dp),
                    colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = WalletThemeTokens.colors.border),
                    modifier = Modifier.fillMaxWidth(),
                )
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text("Nhắc trả thẻ hằng tháng", Modifier.weight(1f))
                    Switch(checked = enabled, onCheckedChange = { enabled = it })
                }
                if (enabled) {
                    OutlinedButton(onClick = { showDate = true }, modifier = Modifier.fillMaxWidth()) {
                        Text(if (due.isEmpty()) "Chọn hạn trả tiếp theo" else "Hạn trả · ${formatDisplayDate(due)}")
                    }
                    if (showDate) IsoDatePickerDialog(
                        due.ifEmpty { java.time.LocalDate.now().toString() },
                        { due = it; showDate = false }, { showDate = false })
                    OutlinedTextField(lead, { if (it.length <= 3 && it.all(Char::isDigit)) lead = it },
                        Modifier.fillMaxWidth(), label = { Text("Nhắc trước 0–365 ngày") }, singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                    OutlinedTextField(expected, { if (it.length <= 12 && it.all(Char::isDigit)) expected = it },
                        Modifier.fillMaxWidth(), label = { Text("Số tiền dự kiến (đ, tùy chọn)") }, singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                    Text("Đặt 0 để nhắc đúng hạn. Xác nhận đã đóng trong Lịch thanh toán.",
                        style = MaterialTheme.typography.bodySmall)
                }
            }

            if (current != null && !reminding) {
                Text("Lưu ví sẽ xóa lịch nhắc trả thẻ này.", color = MaterialTheme.colorScheme.error)
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Tính vào tổng tài sản", style = MaterialTheme.typography.bodyLarge)
                    Text(
                        "Bao gồm số dư ví này trong tổng số dư ở trang chủ",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Switch(checked = includeInTotal, onCheckedChange = { includeInTotal = it })
            }

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Biểu tượng", style = MaterialTheme.typography.labelLarge)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    WalletIconBadge(selectedIcon)
                    OutlinedButton(onClick = { pickPhoto.launch("image/*") }, enabled = !processing) {
                        Text(if (processing) "Đang xử lý…" else "Chọn ảnh riêng")
                    }
                }
                LazyVerticalGrid(
                    columns = GridCells.Fixed(4),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.height(210.dp),
                ) {
                    items(WalletIcons.options, key = { it.fileName }) { opt ->
                        val isSelected = selectedIcon == opt.fileName
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            border = BorderStroke(
                                width = if (isSelected) 2.dp else 1.dp,
                                color = if (isSelected) MaterialTheme.colorScheme.primary else WalletThemeTokens.colors.border,
                            ),
                            color = if (isSelected) WalletThemeTokens.colors.primarySoft else MaterialTheme.colorScheme.surface,
                            modifier = Modifier.clickable(enabled = !processing) { selectedIcon = opt.fileName },
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier.padding(vertical = 8.dp, horizontal = 4.dp),
                            ) {
                                WalletIconBadge(opt.fileName, size = 34.dp)
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    opt.label,
                                    style = MaterialTheme.typography.labelSmall,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                    }
                }
            }

            Button(
                onClick = {
                    val trimmedName = name.trim()
                    val amt = amountText.toLongOrNull()
                    val creditLimit = creditLimitText.toLongOrNull()
                    when {
                        trimmedName.isEmpty() -> formError = "Vui lòng nhập tên ví."
                        amt == null || amt < 0L -> formError = "Vui lòng nhập số tiền ban đầu hợp lệ."
                        reminding && due.isBlank() -> formError = "Chọn hạn trả tiếp theo."
                        reminding && (lead.toIntOrNull() ?: -1) !in 0..365 -> formError = "Nhập từ 0 đến 365 ngày."
                        walletType == "credit_card" && (creditLimit == null || creditLimit <= 0L) ->
                            formError = "Hạn mức thẻ tín dụng phải lớn hơn 0."
                        else -> {
                            formError = null
                            onSave(
                                trimmedName,
                                amt,
                                amountText != initialAmountStr,
                                walletType,
                                creditLimit,
                                if (reminding) CardReminder(due, lead.toInt(), expected.toLongOrNull() ?: 0L) else null,
                                includeInTotal,
                                selectedIcon,
                            )
                        }
                    }
                },
                enabled = !mutating && !processing,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth().height(50.dp),
            ) {
                if (mutating) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(20.dp),
                        strokeWidth = 2.dp,
                        color = MaterialTheme.colorScheme.onPrimary,
                    )
                } else {
                    Text(if (editingSummary == null) "Lưu ví" else "Cập nhật ví", fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}
