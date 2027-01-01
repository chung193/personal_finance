package com.example.wallet.ui.screens.dashboard

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.TrendingUp
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.ArrowDownward
import androidx.compose.material.icons.rounded.ArrowUpward
import androidx.compose.material.icons.rounded.CalendarToday
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.NotificationsNone
import androidx.compose.material.icons.rounded.Savings
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.wallet.core.currentYearMonth
import com.example.wallet.core.elapsedDaysInMonth
import com.example.wallet.core.formatMoney
import com.example.wallet.core.toMonthString
import com.example.wallet.data.analytics.BreakdownEntry
import com.example.wallet.data.model.MonthlyBudget
import com.example.wallet.data.model.NotificationItem
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.AnimatedMoneyText
import com.example.wallet.ui.components.AnimatedProgressBar
import com.example.wallet.ui.components.CategoryIconBadge
import com.example.wallet.ui.components.DonutBreakdownCard
import com.example.wallet.ui.components.ErrorStateView
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MonthSwitcherBar
import com.example.wallet.ui.components.WalletIconBadge
import com.example.wallet.ui.components.WeeklyCashFlowChart
import com.example.wallet.ui.theme.WalletThemeTokens
import java.time.YearMonth
import kotlin.math.abs
import kotlin.math.roundToInt

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DashboardScreen(
    state: WalletUiState,
    onMonthChange: (YearMonth) -> Unit,
    onRefresh: () -> Unit,
    onQuickAddTransaction: () -> Unit,
    onQuickTransfer: () -> Unit,
    onNavigateToBudgets: () -> Unit,
    onNavigateToWallets: () -> Unit,
    onNavigateToNotifications: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors

    val monthStr = state.dashboardMonth.toMonthString()
    val currentMonthStr = currentYearMonth().toMonthString()
    val daysElapsed = elapsedDaysInMonth(monthStr)
    val daysInMonth = state.dashboardMonth.lengthOfMonth()
    val analytics = state.dashboardAnalytics

    Column(modifier = Modifier.fillMaxSize()) {
        // Minimalist Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            val greetingName = state.session?.name.orEmpty()
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = if (greetingName.isBlank()) "Xin chào" else "Xin chào, $greetingName",
                    style = MaterialTheme.typography.titleLarge,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = "Tổng quan tài chính",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            IconButton(onClick = onNavigateToNotifications) {
                BadgedBox(
                    badge = {
                        if (state.unreadNotificationCount > 0) {
                            Badge(containerColor = semantic.expense) {
                                Text(
                                    if (state.unreadNotificationCount > 9) "9+" else state.unreadNotificationCount.toString(),
                                    color = Color.White,
                                )
                            }
                        }
                    },
                ) {
                    Icon(
                        if (state.unreadNotificationCount > 0) Icons.Rounded.Notifications else Icons.Rounded.NotificationsNone,
                        contentDescription = tr("Thông báo"),
                    )
                }
            }
        }

        PullToRefreshBox(
            isRefreshing = state.dashboardLoading && analytics != null,
            onRefresh = onRefresh,
            modifier = Modifier.fillMaxSize(),
        ) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 104.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                // Server-computed wallet balance (matches the web dashboard).
                item {
                    MinimalCard(borderColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.2f)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = MaterialTheme.colorScheme.primary.copy(alpha = 0.1f),
                                modifier = Modifier.size(44.dp),
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        Icons.Rounded.Savings,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.primary,
                                    )
                                }
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    "Tổng số dư ví hiện tại",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                                val balance = state.currentWalletBalance
                                Text(
                                    if (balance == null) "—" else formatMoney(balance),
                                    style = MaterialTheme.typography.titleLarge,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.primary,
                                )
                            }
                            TextButton(onClick = onNavigateToWallets) { Text("Xem ví") }
                        }
                    }
                }

                // Hero Balance Card
                item {
                    Surface(
                        shape = RoundedCornerShape(24.dp),
                        color = semantic.heroCardBg,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(modifier = Modifier.padding(20.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    text = "Tổng tài sản hiện có",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = semantic.heroCardContent.copy(alpha = 0.72f),
                                )
                                TextButton(
                                    onClick = onNavigateToWallets,
                                    colors = ButtonDefaults.textButtonColors(
                                        contentColor = semantic.heroCardContent.copy(alpha = 0.85f),
                                    ),
                                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                                ) {
                                    Text("${state.walletSummaries.size} ví →", style = MaterialTheme.typography.labelMedium)
                                }
                            }

                            AnimatedMoneyText(
                                amount = state.totalBalance,
                                style = MaterialTheme.typography.displaySmall,
                                color = semantic.heroCardContent,
                            )

                            Spacer(Modifier.height(18.dp))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                Button(
                                    onClick = onQuickAddTransaction,
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = Color.White,
                                        contentColor = Color(0xFF111827),
                                    ),
                                    shape = RoundedCornerShape(14.dp),
                                    modifier = Modifier.weight(1f).height(44.dp),
                                    contentPadding = PaddingValues(horizontal = 12.dp),
                                ) {
                                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Ghi thu chi", maxLines = 1)
                                }
                                Button(
                                    onClick = onQuickTransfer,
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = Color.White.copy(alpha = 0.14f),
                                        contentColor = Color.White,
                                    ),
                                    shape = RoundedCornerShape(14.dp),
                                    modifier = Modifier.weight(1f).height(44.dp),
                                    contentPadding = PaddingValues(horizontal = 12.dp),
                                ) {
                                    Icon(Icons.Rounded.SwapHoriz, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Chuyển tiền", maxLines = 1)
                                }
                            }
                        }
                    }
                }

                // Month Selector
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Báo cáo tháng", style = MaterialTheme.typography.titleMedium)
                        MonthSwitcherBar(
                            month = state.dashboardMonth,
                            onMonthChange = onMonthChange,
                        )
                    }
                }

                if (state.dashboardError != null && analytics == null) {
                    item {
                        ErrorStateView(message = state.dashboardError, onRetry = onRefresh)
                    }
                } else if (state.dashboardLoading && analytics == null) {
                    item {
                        Box(
                            modifier = Modifier.fillMaxWidth().padding(vertical = 48.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            CircularProgressIndicator()
                        }
                    }
                } else if (analytics != null) {
                    val avgDaily = if (daysElapsed > 0) analytics.expense / daysElapsed else 0.0

                    // 4 KPI Metrics (2x2)
                    item {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                            ) {
                                MetricTile(
                                    label = "Tổng thu",
                                    amount = analytics.income,
                                    helper = "Thu nhập trong tháng",
                                    icon = Icons.Rounded.ArrowDownward,
                                    tint = semantic.income,
                                    softBg = semantic.incomeSoft,
                                    modifier = Modifier.weight(1f),
                                )
                                MetricTile(
                                    label = "Tổng chi",
                                    amount = analytics.expense,
                                    helper = "Chi tiêu trong tháng",
                                    icon = Icons.Rounded.ArrowUpward,
                                    tint = semantic.expense,
                                    softBg = semantic.expenseSoft,
                                    modifier = Modifier.weight(1f),
                                )
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                            ) {
                                MetricTile(
                                    label = "Dòng tiền ròng",
                                    amount = abs(analytics.net),
                                    prefix = if (analytics.net < 0) "−" else "",
                                    helper = "Thu trừ chi",
                                    icon = Icons.AutoMirrored.Rounded.TrendingUp,
                                    tint = if (analytics.net < 0) semantic.expense else MaterialTheme.colorScheme.primary,
                                    softBg = if (analytics.net < 0) semantic.expenseSoft else semantic.primarySoft,
                                    modifier = Modifier.weight(1f),
                                )
                                MetricTile(
                                    label = "Chi TB / ngày",
                                    amount = avgDaily,
                                    helper = "Trên $daysElapsed ngày đã qua",
                                    icon = Icons.Rounded.CalendarToday,
                                    tint = semantic.warning,
                                    softBg = semantic.warningSoft,
                                    modifier = Modifier.weight(1f),
                                )
                            }
                        }
                    }

                    // Weekly Cash Flow Bar Chart
                    item {
                        WeeklyCashFlowChart(weeks = analytics.weeklyFlow)
                    }

                    // Quick Financial Insights
                    item {
                        QuickInsightsSection(
                            income = analytics.income,
                            expense = analytics.expense,
                            net = analytics.net,
                            avgDaily = avgDaily,
                            daysElapsed = daysElapsed,
                            daysInMonth = daysInMonth,
                            isCurrentMonth = monthStr == currentMonthStr,
                            budget = state.dashboardBudget,
                            topCategory = analytics.expenseByCategory.firstOrNull(),
                            topWallet = analytics.expenseByWallet.firstOrNull(),
                        )
                    }

                    // Budget Overview
                    item {
                        BudgetOverviewCard(
                            budget = state.dashboardBudget,
                            onManageClick = onNavigateToBudgets,
                        )
                    }

                    // Category Donut Breakdowns
                    item {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            DonutBreakdownCard(
                                title = "Chi theo danh mục",
                                entries = analytics.expenseByCategory,
                                total = analytics.expense,
                                accentColor = semantic.expense,
                            )
                            DonutBreakdownCard(
                                title = "Thu theo danh mục",
                                entries = analytics.incomeByCategory,
                                total = analytics.income,
                                accentColor = semantic.income,
                            )
                        }
                    }

                    // Wallet Breakdown
                    item {
                        WalletBreakdownCard(
                            expenseEntries = analytics.expenseByWallet,
                            incomeEntries = analytics.incomeByWallet,
                            expenseTotal = analytics.expense,
                            incomeTotal = analytics.income,
                        )
                    }
                }
            }
        }
    }

}

@Composable
private fun MetricTile(
    label: String,
    amount: Double,
    helper: String,
    icon: ImageVector,
    tint: Color,
    softBg: Color,
    modifier: Modifier = Modifier,
    prefix: String = "",
) {
    MinimalCard(modifier = modifier, contentPadding = 15.dp, cornerRadius = 18.dp) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                label,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Surface(
                shape = RoundedCornerShape(10.dp),
                color = softBg,
                modifier = Modifier.size(30.dp),
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(16.dp))
                }
            }
        }
        Spacer(Modifier.height(10.dp))
        AnimatedMoneyText(
            amount = amount,
            prefix = prefix,
            style = MaterialTheme.typography.titleLarge,
            color = MaterialTheme.colorScheme.onSurface,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            helper,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun QuickInsightsSection(
    income: Double,
    expense: Double,
    net: Double,
    avgDaily: Double,
    daysElapsed: Int,
    daysInMonth: Int,
    isCurrentMonth: Boolean,
    budget: MonthlyBudget?,
    topCategory: BreakdownEntry?,
    topWallet: BreakdownEntry?,
) {
    val semantic = WalletThemeTokens.colors
    val savingRate = if (income > 0.0) (net / income) * 100.0 else null
    val totalBudget = budget?.totalBudget ?: 0.0
    val projectedExpense = if (daysElapsed > 0) (expense / daysElapsed) * daysInMonth else 0.0
    val compareExpense = if (isCurrentMonth) projectedExpense else expense
    val budgetDiff = compareExpense - totalBudget

    MinimalCard(modifier = Modifier.fillMaxWidth()) {
        Text("Phân tích nhanh", style = MaterialTheme.typography.titleMedium)
        Text(
            "Tín hiệu dòng tiền và thói quen chi tiêu",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(14.dp))
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                InsightTile(
                    title = "Tỷ lệ tiết kiệm",
                    value = when {
                        savingRate == null -> "Chưa đủ dữ liệu"
                        savingRate >= 0 -> "${savingRate.roundToInt()}%"
                        else -> "−${abs(savingRate).roundToInt()}%"
                    },
                    description = when {
                        savingRate == null -> "Chưa có thu nhập."
                        savingRate >= 0 -> "Còn lại ${formatMoney(net)}"
                        else -> "Chi vượt thu ${formatMoney(abs(net))}"
                    },
                    valueColor = if (net < 0) semantic.expense else semantic.income,
                    modifier = Modifier.weight(1f),
                )
                InsightTile(
                    title = if (totalBudget > 0) "Tiến độ ngân sách" else "Dự báo chi tiêu",
                    value = when {
                        totalBudget > 0 && budgetDiff > 0 -> "Vượt ${formatMoney(budgetDiff)}"
                        totalBudget > 0 -> "Trong hạn mức"
                        else -> formatMoney(projectedExpense)
                    },
                    description = when {
                        totalBudget > 0 && isCurrentMonth -> "Dự kiến ${formatMoney(projectedExpense)} / ${formatMoney(totalBudget)}"
                        totalBudget > 0 -> "Đã chi ${formatMoney(expense)} / ${formatMoney(totalBudget)}"
                        else -> "TB ${formatMoney(avgDaily)}/ngày"
                    },
                    valueColor = if (totalBudget > 0 && budgetDiff > 0) semantic.expense else MaterialTheme.colorScheme.primary,
                    modifier = Modifier.weight(1f),
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                InsightTile(
                    title = "Chi nhiều nhất (DM)",
                    value = topCategory?.name ?: "Chưa có",
                    description = if (topCategory != null && expense > 0) {
                        "${formatMoney(topCategory.amount)} (${((topCategory.amount / expense) * 100).roundToInt()}%)"
                    } else "Chưa có khoản chi",
                    valueColor = semantic.expense,
                    modifier = Modifier.weight(1f),
                )
                InsightTile(
                    title = "Ví chi nhiều nhất",
                    value = topWallet?.name ?: "Chưa có",
                    description = if (topWallet != null && expense > 0) {
                        "${formatMoney(topWallet.amount)} (${((topWallet.amount / expense) * 100).roundToInt()}%)"
                    } else "Chưa có khoản chi",
                    valueColor = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
}

@Composable
private fun InsightTile(
    title: String,
    value: String,
    description: String,
    valueColor: Color,
    modifier: Modifier = Modifier,
) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(14.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f),
    ) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
                title,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                value,
                style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = "tnum"),
                color = valueColor,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                description,
                style = MaterialTheme.typography.labelSmall.copy(fontFeatureSettings = "tnum"),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun BudgetOverviewCard(
    budget: MonthlyBudget?,
    onManageClick: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    val items = budget?.budgets.orEmpty()
    val total = budget?.totalBudget ?: 0.0
    val spent = budget?.totalSpent ?: 0.0
    val remaining = total - spent
    val percent = if (total > 0) (spent / total).toFloat() else 0f

    MinimalCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column {
                Text("Hạn mức chi tiêu", style = MaterialTheme.typography.titleMedium)
                Text(
                    "Tiến độ ngân sách trong tháng",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            TextButton(onClick = onManageClick) {
                Text("Quản lý")
            }
        }

        Spacer(Modifier.height(10.dp))

        if (items.isEmpty()) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f))
                    .padding(14.dp),
            ) {
                Icon(Icons.Rounded.Savings, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(
                    "Chưa thiết lập ngân sách cho tháng này.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        } else {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Text(
                    "Đã chi ${formatMoney(spent)} / ${formatMoney(total)}",
                    style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"),
                )
                Text(
                    if (remaining < 0) "Vượt ${formatMoney(abs(remaining))}" else "Còn ${formatMoney(remaining)}",
                    style = MaterialTheme.typography.labelMedium.copy(fontFeatureSettings = "tnum"),
                    color = if (remaining < 0) semantic.expense else semantic.income,
                )
            }
            Spacer(Modifier.height(8.dp))
            AnimatedProgressBar(
                progress = percent,
                color = if (percent > 1f) semantic.expense else MaterialTheme.colorScheme.primary,
            )
            Spacer(Modifier.height(14.dp))
            items.sortedByDescending { it.spent / it.amount.coerceAtLeast(1.0) }.take(5).forEachIndexed { idx, item ->
                if (idx > 0) HorizontalDivider(color = semantic.border, modifier = Modifier.padding(vertical = 10.dp))
                val ratio = if (item.amount > 0) (item.spent / item.amount).toFloat() else 0f
                val over = ratio > 1f
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CategoryIconBadge(
                        iconName = item.category.icon,
                        tint = if (over) semantic.expense else MaterialTheme.colorScheme.primary,
                        containerColor = if (over) semantic.expenseSoft else semantic.primarySoft,
                        size = 32.dp,
                    )
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(
                                item.category.name,
                                style = MaterialTheme.typography.bodyMedium,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f),
                            )
                            Text(
                                "${formatMoney(item.spent)} / ${formatMoney(item.amount)}",
                                style = MaterialTheme.typography.labelSmall.copy(fontFeatureSettings = "tnum"),
                                color = if (over) semantic.expense else MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        AnimatedProgressBar(
                            progress = ratio,
                            color = if (over) semantic.expense else MaterialTheme.colorScheme.primary,
                            height = 5.dp,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun WalletBreakdownCard(
    expenseEntries: List<BreakdownEntry>,
    incomeEntries: List<BreakdownEntry>,
    expenseTotal: Double,
    incomeTotal: Double,
) {
    val semantic = WalletThemeTokens.colors
    MinimalCard(modifier = Modifier.fillMaxWidth()) {
        Text("Cơ cấu theo ví", style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(14.dp))
        WalletBreakdownSection(
            label = "Chi tiêu",
            entries = expenseEntries,
            total = expenseTotal,
            color = semantic.expense,
        )
        Spacer(Modifier.height(16.dp))
        WalletBreakdownSection(
            label = "Thu nhập",
            entries = incomeEntries,
            total = incomeTotal,
            color = semantic.income,
        )
    }
}

@Composable
private fun WalletBreakdownSection(
    label: String,
    entries: List<BreakdownEntry>,
    total: Double,
    color: Color,
) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, style = MaterialTheme.typography.labelLarge, color = color)
            Text(
                formatMoney(total),
                style = MaterialTheme.typography.labelMedium.copy(fontFeatureSettings = "tnum"),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        if (entries.isEmpty()) {
            Text(
                if (label == "Chi tiêu") "Chưa có khoản chi." else "Chưa có khoản thu.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        } else {
            entries.take(5).forEach { entry ->
                val pct = if (total > 0.0) (entry.amount / total).toFloat() else 0f
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    WalletIconBadge(entry.icon, size = 30.dp)
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(entry.name, style = MaterialTheme.typography.bodySmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(
                                "${(pct * 100).roundToInt()}% · ${formatMoney(entry.amount)}",
                                style = MaterialTheme.typography.labelSmall.copy(fontFeatureSettings = "tnum"),
                            )
                        }
                        AnimatedProgressBar(progress = pct, color = color, height = 5.dp)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun NotificationsBottomSheet(
    notifications: List<NotificationItem>,
    onDismiss: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = MaterialTheme.colorScheme.surface,
        shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Thông báo & Nhắc việc", style = MaterialTheme.typography.headlineSmall)
            if (notifications.isEmpty()) {
                Text(
                    "Hiện chưa có thông báo mới.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(vertical = 16.dp),
                )
            } else {
                notifications.forEach { item ->
                    val isBudget = item.type == "budget"
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = if (isBudget) semantic.expenseSoft else semantic.primarySoft,
                        border = BorderStroke(
                            1.dp,
                            (if (isBudget) semantic.expense else MaterialTheme.colorScheme.primary).copy(alpha = 0.25f),
                        ),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(
                                item.title,
                                style = MaterialTheme.typography.titleMedium,
                                color = if (isBudget) semantic.expense else MaterialTheme.colorScheme.primary,
                            )
                            Text(item.message, style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
            }
        }
    }
}
