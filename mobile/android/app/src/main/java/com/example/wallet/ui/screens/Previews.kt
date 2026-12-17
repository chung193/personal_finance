package com.example.wallet.ui.screens

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.tooling.preview.Preview
import com.example.wallet.data.analytics.FinanceAnalytics
import com.example.wallet.data.model.BudgetItem
import com.example.wallet.data.model.Category
import com.example.wallet.data.model.CategoryRef
import com.example.wallet.data.model.Event
import com.example.wallet.data.model.MonthlyBudget
import com.example.wallet.data.model.NotificationItem
import com.example.wallet.data.model.ThemePreference
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.UserSession
import com.example.wallet.data.model.Wallet
import com.example.wallet.data.model.WalletRef
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.screens.dashboard.DashboardScreen
import com.example.wallet.ui.screens.more.MoreHubScreen
import com.example.wallet.ui.screens.wallets.WalletsScreen
import com.example.wallet.ui.theme.WalletTheme
import java.time.YearMonth

private fun previewState(): WalletUiState {
    val cash = Wallet(1L, "Tiền mặt", "wallet", "cash", null, 2_450_000.0, true)
    val vcb = Wallet(2L, "Vietcombank", "vietcom-logo", "bank", null, 18_600_000.0, true)
    val vib = Wallet(3L, "VIB Cash Back", "vib-logo", "credit_card", 30_000_000.0, 0.0, false)
    val wallets = listOf(cash, vcb, vib)

    val foodCat = Category(1L, "Ăn uống", "expense", "utensils", null)
    val coffeeCat = Category(2L, "Cà phê", "expense", "coffee", 1L)
    val salaryCat = Category(3L, "Lương", "income", "banknote", null)
    val moveCat = Category(4L, "Di chuyển", "expense", "car", null)
    val categories = listOf(foodCat, coffeeCat, salaryCat, moveCat)

    val txs = listOf(
        Transaction(
            id = 1L,
            note = "Lương tháng",
            date = "2026-04-05",
            amount = 24_000_000.0,
            status = null,
            loanType = null,
            loanTransactionId = null,
            walletId = 2L,
            relatedWalletId = null,
            transactionSubtype = null,
            transferGroupId = null,
            transferDirection = null,
            categoryId = 3L,
            eventId = null,
            wallet = WalletRef(2L, "Vietcombank", "vietcom-logo", "bank"),
            relatedWallet = null,
            category = CategoryRef(3L, "Lương", "income", "banknote"),
            event = null,
        ),
        Transaction(
            id = 2L,
            note = "Ăn trưa cùng team",
            date = "2026-04-08",
            amount = 1_450_000.0,
            status = null,
            loanType = null,
            loanTransactionId = null,
            walletId = 3L,
            relatedWalletId = null,
            transactionSubtype = null,
            transferGroupId = null,
            transferDirection = null,
            categoryId = 1L,
            eventId = null,
            wallet = WalletRef(3L, "VIB Cash Back", "vib-logo", "credit_card"),
            relatedWallet = null,
            category = CategoryRef(1L, "Ăn uống", "expense", "utensils"),
            event = null,
        ),
        Transaction(
            id = 3L,
            note = "Highlands Coffee",
            date = "2026-04-12",
            amount = 420_000.0,
            status = null,
            loanType = null,
            loanTransactionId = null,
            walletId = 1L,
            relatedWalletId = null,
            transactionSubtype = null,
            transferGroupId = null,
            transferDirection = null,
            categoryId = 2L,
            eventId = null,
            wallet = WalletRef(1L, "Tiền mặt", "wallet", "cash"),
            relatedWallet = null,
            category = CategoryRef(2L, "Cà phê", "expense", "coffee"),
            event = null,
        ),
        Transaction(
            id = 4L,
            note = "Đổ xăng & Grab",
            date = "2026-04-16",
            amount = 980_000.0,
            status = null,
            loanType = null,
            loanTransactionId = null,
            walletId = 2L,
            relatedWalletId = null,
            transactionSubtype = null,
            transferGroupId = null,
            transferDirection = null,
            categoryId = 4L,
            eventId = null,
            wallet = WalletRef(2L, "Vietcombank", "vietcom-logo", "bank"),
            relatedWallet = null,
            category = CategoryRef(4L, "Di chuyển", "expense", "car"),
            event = null,
        ),
    )

    val ym = YearMonth.of(2026, 4)
    val analytics = FinanceAnalytics.buildDashboardAnalytics(txs, ym.lengthOfMonth())
    val budget = MonthlyBudget(
        month = "2026-04",
        budgets = listOf(
            BudgetItem(1L, 1L, 4_000_000.0, 1_870_000.0, 2_130_000.0, foodCat),
            BudgetItem(2L, 4L, 1_500_000.0, 980_000.0, 520_000.0, moveCat),
        ),
        totalBudget = 5_500_000.0,
        totalSpent = 2_850_000.0,
        totalRemaining = 2_650_000.0,
    )

    return WalletUiState(
        session = UserSession("token", 1L, "Minh Chung", "chung@example.com", "admin"),
        wallets = wallets,
        allTransactions = txs,
        walletSummaries = FinanceAnalytics.getWalletBalanceSummaries(wallets, txs),
        categories = categories,
        categoryTree = FinanceAnalytics.orderCategoriesAsTree(categories),
        events = listOf(Event(1L, "Du lịch Đà Lạt", "Cuối tuần", "2026-04-10", "2026-04-12", false, 3)),
        notifications = listOf(NotificationItem("1", "info", "Nhắc nhở", "Bạn có 1 thông báo mẫu.")),
        dashboardMonth = ym,
        dashboardTransactions = txs,
        dashboardAnalytics = analytics,
        dashboardBudget = budget,
        creditCardMonth = ym,
    )
}

@Preview(name = "Dashboard Light", showSystemUi = false)
@Composable
fun DashboardLightPreview() {
    WalletTheme(themePreference = ThemePreference.LIGHT) {
        Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            DashboardScreen(
                state = previewState(),
                onMonthChange = {},
                onRefresh = {},
                onQuickAddTransaction = {},
                onQuickTransfer = {},
                onNavigateToBudgets = {},
                onNavigateToWallets = {},
                onNavigateToNotifications = {},
            )
        }
    }
}

@Preview(name = "Dashboard Dark", showSystemUi = false)
@Composable
fun DashboardDarkPreview() {
    WalletTheme(themePreference = ThemePreference.DARK) {
        Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            DashboardScreen(
                state = previewState(),
                onMonthChange = {},
                onRefresh = {},
                onQuickAddTransaction = {},
                onQuickTransfer = {},
                onNavigateToBudgets = {},
                onNavigateToWallets = {},
                onNavigateToNotifications = {},
            )
        }
    }
}

@Preview(name = "Wallets Light")
@Composable
fun WalletsLightPreview() {
    WalletTheme(themePreference = ThemePreference.LIGHT) {
        Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            WalletsScreen(
                state = previewState(),
                onCreditCardMonthChange = {},
                onSaveWallet = { _, _, _, _, _, _, _, _, _, _ -> },
                onDeleteWallet = {},
            )
        }
    }
}

@Preview(name = "More Hub Light")
@Composable
fun MoreHubLightPreview() {
    WalletTheme(themePreference = ThemePreference.LIGHT) {
        Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            MoreHubScreen(
                state = previewState(),
                onOpenRoute = {},
            )
        }
    }
}
