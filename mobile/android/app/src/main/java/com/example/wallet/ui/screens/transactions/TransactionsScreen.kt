package com.example.wallet.ui.screens.transactions

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.FilterList
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.SelectAll
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.wallet.core.currentYearMonth
import com.example.wallet.core.formatGroupDate
import com.example.wallet.core.formatMoney
import com.example.wallet.core.monthDateRange
import com.example.wallet.core.toMonthString
import com.example.wallet.data.model.AppLanguage
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.TransactionFilters
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.i18n.LocalAppLanguage
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.EmptyStateView
import com.example.wallet.ui.components.ErrorStateView
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MonthSwitcherBar
import com.example.wallet.ui.theme.WalletThemeTokens
import java.time.YearMonth
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TransactionsScreen(
    state: WalletUiState,
    onApplyFilters: (TransactionFilters) -> Unit,
    onRefresh: () -> Unit,
    onAddTransaction: () -> Unit,
    onAddTransfer: () -> Unit,
    onEditTransaction: (Transaction) -> Unit,
    onDeleteTransactions: (List<Long>) -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var filtersExpanded by remember { mutableStateOf(false) }
    var searchNote by remember(state.transactionFilters.note) { mutableStateOf(state.transactionFilters.note) }
    var draftMinAmount by remember(state.transactionFilters.minAmount) { mutableStateOf(state.transactionFilters.minAmount) }
    var draftMaxAmount by remember(state.transactionFilters.maxAmount) { mutableStateOf(state.transactionFilters.maxAmount) }
    var selectedIds by remember { mutableStateOf<Set<Long>>(emptySet()) }
    var selectionMode by remember { mutableStateOf(false) }
    var pendingDeleteIds by remember { mutableStateOf<List<Long>?>(null) }

    val selectedMonth = remember(state.transactionFilters.fromDate) {
        runCatching {
            if (state.transactionFilters.fromDate.length >= 7) {
                YearMonth.parse(state.transactionFilters.fromDate.take(7))
            } else currentYearMonth()
        }.getOrDefault(currentYearMonth())
    }

    val totalFiltered = remember(state.filteredTransactions) {
        state.filteredTransactions.sumOf { it.amount }
    }
    val groupedTransactions = remember(state.filteredTransactions) {
        state.filteredTransactions.groupBy { it.date.take(10) }.toList()
    }

    Column(modifier = Modifier.fillMaxSize()) {
        // Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("Giao dịch", style = MaterialTheme.typography.titleLarge)
                Text(
                    "${state.filteredTransactions.size} khoản · ${formatMoney(totalFiltered)}",
                    style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                IconButton(onClick = {
                    selectionMode = !selectionMode
                    if (!selectionMode) selectedIds = emptySet()
                }) {
                    Icon(
                        Icons.Rounded.SelectAll,
                        contentDescription = tr("Chọn nhiều"),
                        tint = if (selectionMode) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                    )
                }
                IconButton(onClick = { filtersExpanded = !filtersExpanded }) {
                    BadgedBox(
                        badge = {
                            if (state.transactionFilters.activeFilterCount > 0) {
                                Badge { Text(state.transactionFilters.activeFilterCount.toString()) }
                            }
                        },
                    ) {
                        Icon(
                            Icons.Rounded.FilterList,
                            contentDescription = tr("Bộ lọc"),
                            tint = if (filtersExpanded) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                        )
                    }
                }
            }
        }

        // Quick Search + Month Switcher
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .animateContentSize(),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Column(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                MonthSwitcherBar(
                    month = selectedMonth,
                    onMonthChange = { ym ->
                        val (from, to) = monthDateRange(ym.toMonthString())
                        onApplyFilters(state.transactionFilters.copy(fromDate = from, toDate = to))
                    },
                    allowFutureMonths = true,
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    OutlinedButton(
                        onClick = onAddTransfer,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, semantic.border),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                        modifier = Modifier.height(38.dp),
                    ) {
                        Icon(Icons.Rounded.SwapHoriz, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Chuyển", style = MaterialTheme.typography.labelMedium)
                    }
                    Spacer(Modifier.width(8.dp))
                    Button(
                        onClick = onAddTransaction,
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                        modifier = Modifier.height(38.dp),
                    ) {
                        Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Thêm", style = MaterialTheme.typography.labelMedium)
                    }
                }
            }

            OutlinedTextField(
                value = searchNote,
                onValueChange = { searchNote = it },
                placeholder = { Text("Tìm theo ghi chú...") },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                trailingIcon = {
                    Row {
                        if (searchNote.isNotEmpty()) {
                            IconButton(onClick = {
                                searchNote = ""
                                onApplyFilters(state.transactionFilters.copy(note = ""))
                            }) {
                                Icon(Icons.Rounded.Close, contentDescription = tr("Xóa tìm kiếm"))
                            }
                        }
                        TextButton(onClick = {
                            onApplyFilters(state.transactionFilters.copy(note = searchNote.trim()))
                        }) {
                            Text("Tìm")
                        }
                    }
                },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = semantic.border),
                modifier = Modifier.fillMaxWidth(),
            )

            // Expandable Filter Panel
            AnimatedVisibility(visible = filtersExpanded) {
                MinimalCard(
                    modifier = Modifier.fillMaxWidth(),
                    contentPadding = 14.dp,
                    cornerRadius = 16.dp,
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text("Lọc nâng cao", style = MaterialTheme.typography.titleMedium)
                            TextButton(onClick = {
                                val (from, to) = monthDateRange(currentYearMonth().toMonthString())
                                searchNote = ""
                                draftMinAmount = ""
                                draftMaxAmount = ""
                                onApplyFilters(TransactionFilters(fromDate = from, toDate = to))
                            }) {
                                Text("Đặt lại")
                            }
                        }

                        // Type chips
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf("" to "Tất cả", "expense" to "Chi tiêu", "income" to "Thu nhập").forEach { (value, label) ->
                                FilterChip(
                                    selected = state.transactionFilters.type == value,
                                    onClick = { onApplyFilters(state.transactionFilters.copy(type = value)) },
                                    label = { Text(label) },
                                )
                            }
                        }

                        // Wallet filter chips
                        if (state.wallets.isNotEmpty()) {
                            Text("Ví", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                item {
                                    FilterChip(
                                        selected = state.transactionFilters.walletId == null,
                                        onClick = { onApplyFilters(state.transactionFilters.copy(walletId = null)) },
                                        label = { Text("Tất cả ví") },
                                    )
                                }
                                items(state.wallets, key = { it.id }) { wallet ->
                                    FilterChip(
                                        selected = state.transactionFilters.walletId == wallet.id,
                                        onClick = { onApplyFilters(state.transactionFilters.copy(walletId = wallet.id)) },
                                        label = { Text(wallet.name) },
                                    )
                                }
                            }
                        }

                        // Category filter chips
                        if (state.categories.isNotEmpty()) {
                            Text("Danh mục", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                item {
                                    FilterChip(
                                        selected = state.transactionFilters.categoryId == null,
                                        onClick = { onApplyFilters(state.transactionFilters.copy(categoryId = null)) },
                                        label = { Text("Tất cả") },
                                    )
                                }
                                items(state.categories, key = { it.id }) { cat ->
                                    FilterChip(
                                        selected = state.transactionFilters.categoryId == cat.id,
                                        onClick = { onApplyFilters(state.transactionFilters.copy(categoryId = cat.id)) },
                                        label = { Text(cat.name) },
                                    )
                                }
                            }
                        }

                        // Amount range
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = draftMinAmount,
                                onValueChange = { draftMinAmount = it.filter(Char::isDigit) },
                                label = { Text("Từ số tiền") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.weight(1f),
                            )
                            OutlinedTextField(
                                value = draftMaxAmount,
                                onValueChange = { draftMaxAmount = it.filter(Char::isDigit) },
                                label = { Text("Đến số tiền") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.weight(1f),
                            )
                        }
                        Button(
                            onClick = {
                                onApplyFilters(
                                    state.transactionFilters.copy(
                                        minAmount = draftMinAmount,
                                        maxAmount = draftMaxAmount,
                                        note = searchNote.trim(),
                                    )
                                )
                            },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text("Áp dụng khoảng tiền")
                        }
                    }
                }
            }

            // Bulk Selection Bar
            AnimatedVisibility(visible = selectionMode) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = semantic.primarySoft,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text(
                            "Đã chọn ${selectedIds.size} giao dịch",
                            style = MaterialTheme.typography.labelLarge,
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            TextButton(onClick = {
                                selectedIds = if (selectedIds.size == state.filteredTransactions.size) {
                                    emptySet()
                                } else {
                                    state.filteredTransactions.map { it.id }.toSet()
                                }
                            }) {
                                Text(if (selectedIds.size == state.filteredTransactions.size) "Bỏ chọn" else "Chọn hết")
                            }
                            Button(
                                onClick = { pendingDeleteIds = selectedIds.toList() },
                                enabled = selectedIds.isNotEmpty(),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = MaterialTheme.colorScheme.error,
                                    contentColor = Color.White,
                                ),
                                shape = RoundedCornerShape(10.dp),
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                            ) {
                                Icon(Icons.Rounded.DeleteOutline, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Xóa")
                            }
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(10.dp))

        PullToRefreshBox(
            isRefreshing = state.transactionsLoading && state.filteredTransactions.isNotEmpty(),
            onRefresh = onRefresh,
            modifier = Modifier.fillMaxSize(),
        ) {
            when {
                state.transactionsError != null && state.filteredTransactions.isEmpty() -> {
                    Box(Modifier.padding(20.dp)) {
                        ErrorStateView(message = state.transactionsError, onRetry = onRefresh)
                    }
                }
                state.transactionsLoading && state.filteredTransactions.isEmpty() -> {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator()
                    }
                }
                state.filteredTransactions.isEmpty() -> {
                    Box(Modifier.padding(20.dp)) {
                        EmptyStateView(
                            title = "Chưa có giao dịch phù hợp",
                            subtitle = "Thử thay đổi bộ lọc hoặc thêm giao dịch mới cho tháng này.",
                            icon = Icons.AutoMirrored.Rounded.ReceiptLong,
                            actionLabel = "Thêm giao dịch",
                            onAction = onAddTransaction,
                        )
                    }
                }
                else -> {
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 104.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        groupedTransactions.forEach { (date, dayTransactions) ->
                            item(key = "day-$date") {
                                TransactionDayHeader(date = date, count = dayTransactions.size)
                            }
                            items(dayTransactions, key = { it.id }) { tx ->
                                val isSelected = tx.id in selectedIds
                                TransactionRowCard(
                                    transaction = tx,
                                    selected = isSelected,
                                    selectionMode = selectionMode,
                                    onClick = {
                                        if (selectionMode) {
                                            selectedIds = if (isSelected) selectedIds - tx.id else selectedIds + tx.id
                                        } else {
                                            onEditTransaction(tx)
                                        }
                                    },
                                    onDelete = { pendingDeleteIds = listOf(tx.id) },
                                    showDate = false,
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    pendingDeleteIds?.let { ids ->
        ConfirmActionDialog(
            title = if (ids.size == 1) "Xóa giao dịch?" else "Xóa ${ids.size} giao dịch?",
            message = "Nếu có giao dịch chuyển tiền, cả hai dòng chuyển tiền liên kết sẽ bị xóa và số dư ví sẽ được điều chỉnh lại.",
            confirmLabel = "Xóa",
            destructive = true,
            onConfirm = {
                onDeleteTransactions(ids)
                selectedIds = emptySet()
                selectionMode = false
            },
            onDismiss = { pendingDeleteIds = null },
        )
    }
}

@Composable
private fun TransactionDayHeader(
    date: String,
    count: Int,
) {
    val language = LocalAppLanguage.current
    val dateLocale = if (language == AppLanguage.EN) Locale.ENGLISH else Locale.forLanguageTag("vi-VN")
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.7f),
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = formatGroupDate(date, dateLocale),
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onSurface,
            )
            Text(
                text = "$count giao dịch",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}
