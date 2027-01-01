package com.example.wallet.ui.screens.utilities

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.GroupAdd
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.wallet.core.evaluateMoneyExpression
import com.example.wallet.core.formatMoney
import com.example.wallet.data.analytics.FinanceAnalytics
import com.example.wallet.data.model.SplitMember
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.EmptyStateView
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.components.MoneyCalculatorField
import com.example.wallet.ui.theme.WalletThemeTokens
import kotlin.math.abs

@Composable
fun SplitExpensesScreen(
    state: WalletUiState,
    onBack: () -> Unit,
    onCreateGroup: (String) -> String,
    onDeleteGroup: (String) -> Unit,
    onAddMember: (eventId: String, name: String) -> Boolean,
    onRemoveMember: (eventId: String, memberId: String) -> Unit,
    onAddExpense: (eventId: String, description: String, amount: Long, payerId: String) -> Unit,
    onRemoveExpense: (eventId: String, expenseId: String) -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var activeGroupId by remember(state.splitEvents) {
        mutableStateOf(state.splitEvents.firstOrNull()?.id)
    }
    if (activeGroupId != null && state.splitEvents.none { it.id == activeGroupId }) {
        activeGroupId = state.splitEvents.firstOrNull()?.id
    }
    val activeEvent = state.splitEvents.firstOrNull { it.id == activeGroupId }

    var showCreateGroupSheet by remember { mutableStateOf(false) }
    var showAddMemberSheet by remember { mutableStateOf(false) }
    var showAddExpenseSheet by remember { mutableStateOf(false) }
    var confirmDeleteGroupId by remember { mutableStateOf<String?>(null) }

    val summary = remember(activeEvent) {
        activeEvent?.let { FinanceAnalytics.calculateSplitBalances(it) }
    }

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Chia tiền nhóm",
            subtitle = "Lưu trực tiếp trên thiết bị",
            onBack = onBack,
            actions = {
                IconButton(onClick = { showCreateGroupSheet = true }) {
                    Icon(Icons.Rounded.GroupAdd, contentDescription = tr("Tạo nhóm mới"))
                }
            },
        )

        if (state.splitEvents.isEmpty() || activeEvent == null || summary == null) {
            Box(Modifier.padding(20.dp)) {
                EmptyStateView(
                    title = "Chưa có nhóm chia tiền",
                    subtitle = "Tạo nhóm cho chuyến đi, buổi ăn uống và thêm thành viên để tính tự động ai cần trả ai.",
                    icon = Icons.Rounded.Groups,
                    actionLabel = "Tạo nhóm mới",
                    onAction = { showCreateGroupSheet = true },
                )
            }
        } else {
            val memberById = remember(activeEvent.members) { activeEvent.members.associateBy { it.id } }

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 96.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                item {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(state.splitEvents, key = { it.id }) { ev ->
                            FilterChip(
                                selected = ev.id == activeEvent.id,
                                onClick = { activeGroupId = ev.id },
                                label = { Text(ev.name) },
                            )
                        }
                    }
                }

                item {
                    MinimalCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(activeEvent.name, style = MaterialTheme.typography.titleLarge)
                                Text(
                                    "${activeEvent.members.size} thành viên • ${activeEvent.expenses.size} khoản chi",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            IconButton(onClick = { confirmDeleteGroupId = activeEvent.id }) {
                                Icon(
                                    Icons.Rounded.DeleteOutline,
                                    contentDescription = tr("Xóa nhóm"),
                                    tint = semantic.expense,
                                )
                            }
                        }
                        Spacer(Modifier.height(14.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Surface(
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(12.dp),
                                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                            ) {
                                Column(Modifier.padding(12.dp)) {
                                    Text("Tổng chi", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Spacer(Modifier.height(2.dp))
                                    Text(
                                        formatMoney(summary.totalSpent),
                                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold, fontFeatureSettings = "tnum"),
                                    )
                                }
                            }
                            Surface(
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(12.dp),
                                color = semantic.primarySoft,
                            ) {
                                Column(Modifier.padding(12.dp)) {
                                    Text("Mỗi người", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                    Spacer(Modifier.height(2.dp))
                                    Text(
                                        formatMoney(summary.fairShare),
                                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold, fontFeatureSettings = "tnum"),
                                        color = MaterialTheme.colorScheme.primary,
                                    )
                                }
                            }
                        }
                    }
                }

                // Settlements
                item {
                    MinimalCard {
                        Text("Đề xuất hoàn tiền", style = MaterialTheme.typography.titleMedium)
                        Spacer(Modifier.height(10.dp))
                        if (summary.transfers.isEmpty()) {
                            Text(
                                if (activeEvent.members.isEmpty()) "Thêm thành viên để bắt đầu tính chia tiền."
                                else "Mọi người đã cân bằng, không cần hoàn tiền.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        } else {
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                summary.transfers.forEach { t ->
                                    val fromName = memberById[t.fromMemberId]?.name ?: "?"
                                    val toName = memberById[t.toMemberId]?.name ?: "?"
                                    Surface(
                                        shape = RoundedCornerShape(12.dp),
                                        color = semantic.primarySoft.copy(alpha = 0.55f),
                                    ) {
                                        Row(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .padding(horizontal = 12.dp, vertical = 10.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                        ) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                                modifier = Modifier.weight(1f),
                                            ) {
                                                Text(fromName, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                Icon(Icons.AutoMirrored.Rounded.ArrowForward, contentDescription = null, modifier = Modifier.size(16.dp), tint = MaterialTheme.colorScheme.primary)
                                                Text(toName, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            }
                                            Text(
                                                formatMoney(t.amount),
                                                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold, fontFeatureSettings = "tnum"),
                                                color = MaterialTheme.colorScheme.primary,
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // Members
                item {
                    MinimalCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text("Thành viên (${activeEvent.members.size})", style = MaterialTheme.typography.titleMedium)
                            OutlinedButton(
                                onClick = { showAddMemberSheet = true },
                                shape = RoundedCornerShape(12.dp),
                            ) {
                                Icon(Icons.Rounded.PersonAdd, contentDescription = null, modifier = Modifier.size(17.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Thêm")
                            }
                        }
                        Spacer(Modifier.height(10.dp))
                        if (activeEvent.members.isEmpty()) {
                            Text(
                                "Chưa có thành viên nào.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        } else {
                            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                activeEvent.members.forEachIndexed { idx, member ->
                                    val paid = summary.paid[member.id] ?: 0L
                                    val balance = summary.balances[member.id] ?: 0L
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(member.name, style = MaterialTheme.typography.titleSmall)
                                            Text(
                                                "Đã trả: ${formatMoney(paid)}",
                                                style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"),
                                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                            )
                                        }
                                        val balLabel = when {
                                            balance > 0L -> "Nhận ${formatMoney(balance)}"
                                            balance < 0L -> "Trả ${formatMoney(abs(balance))}"
                                            else -> "Cân bằng"
                                        }
                                        val balColor = when {
                                            balance > 0L -> semantic.income
                                            balance < 0L -> semantic.expense
                                            else -> MaterialTheme.colorScheme.onSurfaceVariant
                                        }
                                        Text(
                                            balLabel,
                                            style = MaterialTheme.typography.labelLarge.copy(fontFeatureSettings = "tnum"),
                                            color = balColor,
                                        )
                                        IconButton(
                                            onClick = { onRemoveMember(activeEvent.id, member.id) },
                                            modifier = Modifier.size(32.dp),
                                        ) {
                                            Icon(Icons.Rounded.Close, contentDescription = tr("Xóa thành viên"), modifier = Modifier.size(16.dp))
                                        }
                                    }
                                    if (idx < activeEvent.members.lastIndex) {
                                        HorizontalDivider(color = semantic.border.copy(alpha = 0.6f))
                                    }
                                }
                            }
                        }
                    }
                }

                // Expenses
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Khoản chi (${activeEvent.expenses.size})", style = MaterialTheme.typography.titleMedium)
                        Button(
                            onClick = { showAddExpenseSheet = true },
                            enabled = activeEvent.members.isNotEmpty(),
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Thêm khoản chi")
                        }
                    }
                }

                if (activeEvent.expenses.isEmpty()) {
                    item {
                        MinimalCard {
                            Text(
                                if (activeEvent.members.isEmpty()) "Thêm ít nhất một thành viên trước khi nhập khoản chi."
                                else "Chưa có khoản chi nào trong nhóm này.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                } else {
                    items(activeEvent.expenses.reversed(), key = { it.id }) { ex ->
                        val payerName = memberById[ex.payerId]?.name ?: "Chưa xác định"
                        MinimalCard(contentPadding = 12.dp) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(ex.description, style = MaterialTheme.typography.titleSmall)
                                    Text(
                                        "Người trả: $payerName",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                                Text(
                                    formatMoney(ex.amount),
                                    style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold, fontFeatureSettings = "tnum"),
                                )
                                IconButton(
                                    onClick = { onRemoveExpense(activeEvent.id, ex.id) },
                                    modifier = Modifier.size(32.dp),
                                ) {
                                    Icon(Icons.Rounded.DeleteOutline, contentDescription = tr("Xóa"), modifier = Modifier.size(18.dp))
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCreateGroupSheet) {
        SingleNameSheet(
            title = "Tạo nhóm chia tiền",
            label = "Tên nhóm / sự kiện",
            confirmText = "Tạo nhóm",
            onConfirm = { name ->
                val id = onCreateGroup(name)
                activeGroupId = id
                showCreateGroupSheet = false
            },
            onDismiss = { showCreateGroupSheet = false },
        )
    }

    if (showAddMemberSheet && activeEvent != null) {
        SingleNameSheet(
            title = "Thêm thành viên",
            label = "Tên thành viên",
            confirmText = "Thêm thành viên",
            onConfirm = { name ->
                if (onAddMember(activeEvent.id, name)) {
                    showAddMemberSheet = false
                }
            },
            onDismiss = { showAddMemberSheet = false },
        )
    }

    if (showAddExpenseSheet && activeEvent != null) {
        AddSplitExpenseSheet(
            members = activeEvent.members,
            onConfirm = { desc, amt, payerId ->
                onAddExpense(activeEvent.id, desc, amt, payerId)
                showAddExpenseSheet = false
            },
            onDismiss = { showAddExpenseSheet = false },
        )
    }

    confirmDeleteGroupId?.let { id ->
        ConfirmActionDialog(
            title = "Xóa nhóm chia tiền?",
            message = "Nhóm và toàn bộ khoản chi trong nhóm sẽ bị xóa khỏi thiết bị.",
            confirmLabel = "Xóa",
            destructive = true,
            onConfirm = {
                onDeleteGroup(id)
                confirmDeleteGroupId = null
            },
            onDismiss = { confirmDeleteGroupId = null },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SingleNameSheet(
    title: String,
    label: String,
    confirmText: String,
    onConfirm: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var text by remember { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        containerColor = MaterialTheme.colorScheme.surface,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .imePadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(title, style = MaterialTheme.typography.titleLarge)
            OutlinedTextField(
                value = text,
                onValueChange = {
                    text = it
                    errorMsg = null
                },
                label = { Text(label) },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = semantic.border,
                ),
                modifier = Modifier.fillMaxWidth(),
            )
            if (errorMsg != null) {
                Text(errorMsg!!, style = MaterialTheme.typography.bodySmall, color = semantic.expense)
            }
            Button(
                onClick = {
                    if (text.isBlank()) {
                        errorMsg = "Vui lòng nhập thông tin."
                        return@Button
                    }
                    onConfirm(text.trim())
                },
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
            ) {
                Text(confirmText)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AddSplitExpenseSheet(
    members: List<SplitMember>,
    onConfirm: (description: String, amount: Long, payerId: String) -> Unit,
    onDismiss: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var description by remember { mutableStateOf("") }
    var amountExpr by remember { mutableStateOf("") }
    var payerId by remember(members) { mutableStateOf(members.firstOrNull()?.id.orEmpty()) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        containerColor = MaterialTheme.colorScheme.surface,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .imePadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text("Thêm khoản chi chung", style = MaterialTheme.typography.titleLarge)

            OutlinedTextField(
                value = description,
                onValueChange = {
                    description = it
                    errorMsg = null
                },
                label = { Text("Nội dung khoản chi") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = semantic.border,
                ),
                modifier = Modifier.fillMaxWidth(),
            )

            MoneyCalculatorField(
                value = amountExpr,
                onValueChange = {
                    amountExpr = it
                    errorMsg = null
                },
                label = "Số tiền",
                isError = errorMsg != null && evaluateMoneyExpression(amountExpr) == null,
            )

            Text(
                "Người đã trả",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(members, key = { it.id }) { m ->
                    val selected = m.id == payerId
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = if (selected) semantic.primarySoft else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                        border = if (selected) BorderStroke(1.dp, MaterialTheme.colorScheme.primary) else null,
                        modifier = Modifier.clickable { payerId = m.id },
                    ) {
                        Text(
                            m.name,
                            style = MaterialTheme.typography.labelLarge,
                            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                        )
                    }
                }
            }

            if (errorMsg != null) {
                Text(errorMsg!!, style = MaterialTheme.typography.bodySmall, color = semantic.expense)
            }

            Button(
                onClick = {
                    val amount = evaluateMoneyExpression(amountExpr)
                    when {
                        description.isBlank() -> errorMsg = "Vui lòng nhập nội dung khoản chi."
                        amount == null || amount <= 0L -> errorMsg = "Số tiền phải lớn hơn 0."
                        payerId.isBlank() -> errorMsg = "Vui lòng chọn người đã trả."
                        else -> onConfirm(description.trim(), amount, payerId)
                    }
                },
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
            ) {
                Text("Thêm khoản chi")
            }
        }
    }
}
