package com.example.wallet.ui.screens.notifications

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.example.wallet.core.currentYearMonth
import com.example.wallet.data.model.NotificationItem
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.theme.WalletThemeTokens
import java.time.YearMonth

@Composable
fun NotificationsScreen(
    state: WalletUiState,
    onBack: () -> Unit,
    onOpened: () -> Unit,
    onNotificationClick: (NotificationItem) -> Unit,
) {
    LaunchedEffect(Unit) { onOpened() }
    val semantic = WalletThemeTokens.colors

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(title = "Thông báo", subtitle = "Tất cả thông báo và nhắc việc", onBack = onBack)
        if (state.notifications.isEmpty()) {
            Text(
                "Chưa có thông báo nào.",
                modifier = Modifier.padding(24.dp),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(horizontal = 20.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                items(state.notifications, key = { it.readKey }) { item ->
                    val isBudget = item.type == "budget"
                    val unread = item.readKey !in state.seenNotificationKeys
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .then(if (isBudget) Modifier.clickable { onNotificationClick(item) } else Modifier),
                        shape = RoundedCornerShape(16.dp),
                        color = if (isBudget) semantic.expenseSoft else MaterialTheme.colorScheme.surface,
                        border = androidx.compose.foundation.BorderStroke(
                            1.dp,
                            (if (isBudget) semantic.expense else semantic.border).copy(alpha = 0.45f),
                        ),
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                            Text(
                                tr(item.title) + if (unread) "  •" else "",
                                style = MaterialTheme.typography.titleMedium,
                                color = if (isBudget) semantic.expense else MaterialTheme.colorScheme.onSurface,
                            )
                            Text(item.message, style = MaterialTheme.typography.bodyMedium)
                            if (isBudget) {
                                val month = item.month?.let { runCatching { YearMonth.parse(it) }.getOrNull() }
                                    ?: currentYearMonth()
                                Text("Mở ngân sách tháng $month", style = MaterialTheme.typography.labelMedium, color = semantic.expense)
                            }
                        }
                    }
                }
            }
        }
    }
}
