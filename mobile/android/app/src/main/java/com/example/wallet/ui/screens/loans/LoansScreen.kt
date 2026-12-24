package com.example.wallet.ui.screens.loans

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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.wallet.core.formatDisplayDate
import com.example.wallet.core.formatMoney
import com.example.wallet.core.formatSignedMoney
import com.example.wallet.data.model.Transaction
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.EmptyStateView
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.components.WalletIconBadge
import com.example.wallet.ui.theme.WalletThemeTokens

private val principalLoanTypes = setOf("borrowing", "lending")

private fun outstandingAmount(transaction: Transaction): Double =
    transaction.remainingAmount
        ?.coerceAtLeast(0.0)
        ?: if (transaction.status == "pending") transaction.amount else 0.0

private fun isOutstanding(transaction: Transaction): Boolean =
    transaction.loanType in principalLoanTypes && outstandingAmount(transaction) >= 0.01

@Composable
fun LoansScreen(
    state: WalletUiState,
    onBack: () -> Unit,
    onRefresh: () -> Unit,
    onCompleteLoan: (Transaction) -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var activeTab by remember { mutableStateOf("all") } // "borrowing", "lending", "all"
    var statusFilter by remember { mutableStateOf("all") } // "all", "pending", "completed"
    var pendingCompleteTx by remember { mutableStateOf<Transaction?>(null) }

    val tabFiltered = remember(state.loanTransactions, activeTab) {
        state.loanTransactions.filter { tx ->
            when (activeTab) {
                "borrowing" -> tx.loanType == "borrowing" || tx.loanType == "borrowing_repayment"
                "lending" -> tx.loanType == "lending" || tx.loanType == "lending_repayment"
                else -> true
            }
        }
    }

    val displayedLoans = remember(tabFiltered, statusFilter) {
        tabFiltered.filter { tx ->
            when (statusFilter) {
                "pending" -> isOutstanding(tx)
                "completed" -> !isOutstanding(tx)
                else -> true
            }
        }.sortedWith(compareByDescending<Transaction> { it.date.take(10) }.thenByDescending { it.id })
    }

    val pendingCount = tabFiltered.count(::isOutstanding)
    val pendingAmount = tabFiltered
        .filter(::isOutstanding)
        .sumOf(::outstandingAmount)
    val completedCount = tabFiltered.count { !isOutstanding(it) && it.loanType in principalLoanTypes }

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Quản lý vay nợ",
            subtitle = "Theo dõi khoản đi vay và cho vay",
            onBack = onBack,
        )

        PullToRefreshBox(
            isRefreshing = state.transactionsLoading && state.loanTransactions.isNotEmpty(),
            onRefresh = onRefresh,
            modifier = Modifier.weight(1f),
        ) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 88.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        LoanSummaryCard(
                            label = "Chưa tất toán",
                            value = "$pendingCount khoản",
                            color = semantic.warning,
                            modifier = Modifier.weight(1f),
                        )
                        LoanSummaryCard(
                            label = "Giá trị còn lại",
                            value = formatMoney(pendingAmount),
                            color = MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.weight(1.25f),
                        )
                        LoanSummaryCard(
                            label = "Hoàn thành",
                            value = "$completedCount",
                            color = semantic.income,
                            modifier = Modifier.weight(0.85f),
                        )
                    }
                }

                item {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilterChip(
                                selected = activeTab == "borrowing",
                                onClick = { activeTab = "borrowing" },
                                label = { Text("Đi vay") },
                            )
                            FilterChip(
                                selected = activeTab == "lending",
                                onClick = { activeTab = "lending" },
                                label = { Text("Cho vay") },
                            )
                            FilterChip(
                                selected = activeTab == "all",
                                onClick = { activeTab = "all" },
                                label = { Text("Tất cả") },
                            )
                        }

                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            item {
                                FilterChip(
                                    selected = statusFilter == "all",
                                    onClick = { statusFilter = "all" },
                                    label = { Text("Mọi trạng thái") },
                                )
                            }
                            item {
                                FilterChip(
                                    selected = statusFilter == "pending",
                                    onClick = { statusFilter = "pending" },
                                    label = { Text("Chưa hoàn thành") },
                                )
                            }
                            item {
                                FilterChip(
                                    selected = statusFilter == "completed",
                                    onClick = { statusFilter = "completed" },
                                    label = { Text("Đã hoàn thành") },
                                )
                            }
                        }
                    }
                }

                if (displayedLoans.isEmpty()) {
                    item {
                        Box(modifier = Modifier.padding(top = 8.dp)) {
                            EmptyStateView(
                                title = "Chưa có khoản vay nào",
                                subtitle = "Các giao dịch thuộc danh mục Đi vay / Cho vay sẽ xuất hiện tự động tại đây.",
                                icon = Icons.Rounded.VolunteerActivism,
                            )
                        }
                    }
                } else {
                    items(displayedLoans, key = { it.id }) { tx ->
                        LoanTransactionCard(
                            transaction = tx,
                            busy = state.mutating,
                            onComplete = { pendingCompleteTx = tx },
                        )
                    }
                }
            }
        }
    }

    pendingCompleteTx?.let { tx ->
        val actionText = if (tx.loanType == "borrowing") "trả nợ" else "thu hồi cho vay"
        ConfirmActionDialog(
            title = "Hoàn thành khoản vay?",
            message = "Hệ thống sẽ tự động tạo giao dịch $actionText cho phần còn lại và đánh dấu khoản này đã hoàn thành.",
            confirmLabel = "Hoàn thành",
            destructive = false,
            onConfirm = {
                onCompleteLoan(tx)
                pendingCompleteTx = null
            },
            onDismiss = { pendingCompleteTx = null },
        )
    }
}

@Composable
private fun LoanSummaryCard(
    label: String,
    value: String,
    color: Color,
    modifier: Modifier = Modifier,
) {
    MinimalCard(modifier = modifier, contentPadding = 12.dp) {
        Text(
            label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            value,
            style = MaterialTheme.typography.titleSmall.copy(
                fontWeight = FontWeight.SemiBold,
                fontFeatureSettings = "tnum",
            ),
            color = color,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun LoanTransactionCard(
    transaction: Transaction,
    busy: Boolean,
    onComplete: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    val isPrincipal = transaction.loanType in principalLoanTypes
    val isPending = isOutstanding(transaction)
    val isIncome = transaction.category?.type == "income"

    val loanLabel = when (transaction.loanType) {
        "borrowing" -> "Đi vay"
        "borrowing_repayment" -> "Trả nợ"
        "lending" -> "Cho vay"
        "lending_repayment" -> "Thu hồi cho vay"
        else -> "Khoản vay"
    }

    val statusText = when {
        !isPrincipal -> "Đã hoàn thành"
        isPending -> "Chưa hoàn thành"
        else -> "Đã hoàn thành"
    }
    val statusBg = when {
        !isPrincipal -> MaterialTheme.colorScheme.surfaceVariant
        isPending -> semantic.warningSoft
        else -> semantic.incomeSoft
    }
    val statusFg = when {
        !isPrincipal -> MaterialTheme.colorScheme.onSurfaceVariant
        isPending -> semantic.warning
        else -> semantic.income
    }

    MinimalCard {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            WalletIconBadge(iconName = transaction.wallet?.icon, size = 40.dp)
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        loanLabel,
                        style = MaterialTheme.typography.titleSmall,
                    )
                    Surface(shape = RoundedCornerShape(6.dp), color = statusBg) {
                        Text(
                            statusText,
                            style = MaterialTheme.typography.labelSmall,
                            color = statusFg,
                            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                        )
                    }
                }
                Spacer(Modifier.height(2.dp))
                Text(
                    transaction.note.ifBlank { "Không có ghi chú" },
                    style = MaterialTheme.typography.bodyMedium,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                transaction.transactionCode?.let {
                    Text(
                        it,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary,
                    )
                }
                Text(
                    "${transaction.wallet?.name ?: "Không xác định"} • ${formatDisplayDate(transaction.date)}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Text(
                formatSignedMoney(transaction.amount, isIncome),
                style = MaterialTheme.typography.titleSmall.copy(
                    fontWeight = FontWeight.SemiBold,
                    fontFeatureSettings = "tnum",
                ),
                color = if (isIncome) semantic.income else semantic.expense,
            )
        }

        if (isPending) {
            Spacer(Modifier.height(10.dp))
            OutlinedButton(
                onClick = onComplete,
                enabled = !busy,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Icon(Icons.Rounded.Check, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("Tạo hoàn trả & hoàn thành")
            }
        }
    }
}
