package com.example.wallet.ui.screens.events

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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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
import com.example.wallet.data.model.Transaction
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.EmptyStateView
import com.example.wallet.ui.components.ErrorStateView
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.screens.transactions.TransactionRowCard
import com.example.wallet.ui.theme.WalletThemeTokens

@Composable
fun EventDetailScreen(
    eventId: Long,
    state: WalletUiState,
    onBack: () -> Unit,
    onLoadEvent: (Long) -> Unit,
    onAddEventTransaction: (Long) -> Unit,
    onEditTransaction: (Transaction) -> Unit,
    onDeleteTransaction: (Long) -> Unit,
    onSaveEvent: (
        editingId: Long?,
        name: String,
        description: String?,
        startDate: String?,
        endDate: String?,
        isCompleted: Boolean,
        onComplete: () -> Unit,
    ) -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var showEditEventSheet by remember { mutableStateOf(false) }
    var pendingDeleteTx by remember { mutableStateOf<Transaction?>(null) }

    LaunchedEffect(eventId) {
        onLoadEvent(eventId)
    }

    val event = state.activeEvent?.takeIf { it.id == eventId }
        ?: state.events.firstOrNull { it.id == eventId }

    val txs = state.activeEventTransactions
    val totalExpense = txs.filter { !it.isTransfer && it.effectiveType == "expense" }.sumOf { it.amount }
    val totalIncome = txs.filter { !it.isTransfer && it.effectiveType == "income" }.sumOf { it.amount }

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = event?.name ?: "Chi tiết sự kiện",
            subtitle = if (event?.isCompleted == true) "Đã hoàn thành" else "Đang diễn ra",
            onBack = onBack,
            actions = {
                if (event != null) {
                    IconButton(onClick = { showEditEventSheet = true }) {
                        Icon(Icons.Rounded.Edit, contentDescription = tr("Sửa sự kiện"))
                    }
                }
            },
        )

        PullToRefreshBox(
            isRefreshing = state.eventDetailLoading && event != null,
            onRefresh = { onLoadEvent(eventId) },
            modifier = Modifier.weight(1f),
        ) {
            when {
                state.eventDetailError != null && event == null -> {
                    Box(Modifier.padding(20.dp)) {
                        ErrorStateView(message = state.eventDetailError, onRetry = { onLoadEvent(eventId) })
                    }
                }
                state.eventDetailLoading && event == null -> {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator()
                    }
                }
                else -> {
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 96.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        if (event != null) {
                            item {
                                MinimalCard {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Text(
                                            buildString {
                                                if (!event.startDate.isNullOrBlank()) append(formatDisplayDate(event.startDate))
                                                if (!event.endDate.isNullOrBlank()) {
                                                    if (isNotEmpty()) append(" → ")
                                                    append(formatDisplayDate(event.endDate))
                                                }
                                            }.ifBlank { "Không giới hạn thời gian" },
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                        Surface(
                                            shape = RoundedCornerShape(8.dp),
                                            color = if (event.isCompleted) MaterialTheme.colorScheme.surfaceVariant else semantic.incomeSoft,
                                        ) {
                                            Text(
                                                if (event.isCompleted) "Hoàn thành" else "Đang diễn ra",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = if (event.isCompleted) MaterialTheme.colorScheme.onSurfaceVariant else semantic.income,
                                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                            )
                                        }
                                    }
                                    if (!event.description.isNullOrBlank()) {
                                        Spacer(Modifier.height(8.dp))
                                        Text(event.description, style = MaterialTheme.typography.bodyMedium)
                                    }
                                    Spacer(Modifier.height(14.dp))
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    ) {
                                        EventMetricBox("Giao dịch", txs.size.toString(), MaterialTheme.colorScheme.onSurface, Modifier.weight(1f))
                                        EventMetricBox("Tổng chi", formatMoney(totalExpense), semantic.expense, Modifier.weight(1f))
                                        EventMetricBox("Tổng thu", formatMoney(totalIncome), semantic.income, Modifier.weight(1f))
                                    }
                                }
                            }
                        }

                        item {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text("Giao dịch sự kiện (${txs.size})", style = MaterialTheme.typography.titleMedium)
                                Button(
                                    onClick = { onAddEventTransaction(eventId) },
                                    shape = RoundedCornerShape(12.dp),
                                ) {
                                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Thêm giao dịch")
                                }
                            }
                        }

                        if (txs.isEmpty()) {
                            item {
                                EmptyStateView(
                                    title = "Chưa có giao dịch trong sự kiện",
                                    subtitle = "Thêm các khoản thu chi gắn với sự kiện này để thống kê chi phí.",
                                    icon = Icons.AutoMirrored.Rounded.ReceiptLong,
                                    actionLabel = "Thêm giao dịch",
                                    onAction = { onAddEventTransaction(eventId) },
                                )
                            }
                        } else {
                            items(txs, key = { it.id }) { tx ->
                                TransactionRowCard(
                                    transaction = tx,
                                    selected = false,
                                    selectionMode = false,
                                    onClick = { onEditTransaction(tx) },
                                    onDelete = { pendingDeleteTx = tx },
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    if (showEditEventSheet && event != null) {
        EventFormSheet(
            editing = event,
            busy = state.mutating,
            onSave = { name, desc, start, end, completed ->
                onSaveEvent(event.id, name, desc, start, end, completed) {
                    showEditEventSheet = false
                }
            },
            onDismiss = { showEditEventSheet = false },
        )
    }

    pendingDeleteTx?.let { tx ->
        ConfirmActionDialog(
            title = "Xóa giao dịch?",
            message = "Bạn chắc chắn muốn xóa giao dịch ${tx.note.ifBlank { formatMoney(tx.amount) }}?",
            confirmLabel = "Xóa",
            destructive = true,
            onConfirm = {
                onDeleteTransaction(tx.id)
                pendingDeleteTx = null
            },
            onDismiss = { pendingDeleteTx = null },
        )
    }
}

@Composable
private fun EventMetricBox(
    label: String,
    value: String,
    color: Color,
    modifier: Modifier = Modifier,
) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(12.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
    ) {
        Column(modifier = Modifier.padding(10.dp)) {
            Text(
                label,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Spacer(Modifier.height(2.dp))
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
}
