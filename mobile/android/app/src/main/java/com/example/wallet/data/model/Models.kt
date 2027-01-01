package com.example.wallet.data.model

data class UserSession(
    val token: String,
    val id: Long,
    val name: String,
    val email: String,
    val type: String = "user",
    val showTour: Boolean = false,
) {
    val isAdmin: Boolean get() = type == "admin"
}

enum class ThemePreference(val key: String, val label: String) {
    SYSTEM("system", "Theo hệ thống"),
    LIGHT("light", "Sáng"),
    DARK("dark", "Tối");

    companion object {
        fun fromKey(key: String?): ThemePreference =
            entries.firstOrNull { it.key == key } ?: SYSTEM
    }
}

enum class AppLanguage(val key: String, val nativeLabel: String) {
    VI("vi", "Tiếng Việt"),
    EN("en", "English");

    companion object {
        fun fromKey(key: String?): AppLanguage =
            entries.firstOrNull { it.key == key } ?: VI
    }
}

data class CardReminder(val due: String, val lead: Int, val amount: Long)

data class Wallet(
    val id: Long,
    val name: String,
    val icon: String,
    val walletType: String, // "cash", "bank", "credit_card"
    val creditLimit: Double?,
    val amount: Double,
    val includeInTotal: Boolean,
    val userId: Long = 0,
    val cardReminder: CardReminder? = null,
)

/** Balance payload from GET wallet/balances (server-computed, query-efficient). */
data class WalletBalance(
    val id: Long,
    val name: String,
    val walletType: String,
    val includeInTotal: Boolean,
    val currentBalance: Double,
    val creditUsedAmount: Double? = null,
)

data class CategoryTrendRow(
    val period: String,
    val categoryId: Long,
    val amount: Double,
)

data class CategoryTrends(
    val categories: List<Category>,
    val rows: List<CategoryTrendRow>,
)

data class TelegramSettings(
    val httpsReady: Boolean = false,
    val personal: Boolean = false,
    val sharedConfigured: Boolean = false,
    val connected: Boolean = false,
    val configured: Boolean = false,
    val walletId: Long? = null,
    val expenseCategoryId: Long? = null,
    val incomeCategoryId: Long? = null,
    val botUsername: String = "",
)

data class TelegramLink(val code: String, val startUrl: String)

data class WalletSummary(
    val wallet: Wallet,
    val initialAmount: Double,
    val currentBalance: Double,
    val transferNetAmount: Double,
)

data class Category(
    val id: Long,
    val name: String,
    val type: String, // "income", "expense"
    val icon: String,
    val parentId: Long?,
    val userId: Long = 0,
)

data class CategoryNode(
    val category: Category,
    val depth: Int,
    val childCount: Int,
)

data class Event(
    val id: Long,
    val name: String,
    val description: String?,
    val startDate: String?,
    val endDate: String?,
    val isCompleted: Boolean,
    val transactionsCount: Int = 0,
    val userId: Long = 0,
)

data class Transaction(
    val id: Long,
    val transactionCode: String? = null,
    val note: String,
    val date: String,
    val amount: Double,
    val remainingAmount: Double? = null,
    val status: String?, // "pending", "completed", "cancelled"
    val loanType: String?, // "borrowing", "borrowing_repayment", "lending", "lending_repayment"
    val loanTransactionId: Long?,
    val walletId: Long,
    val relatedWalletId: Long?,
    val transactionSubtype: String?, // "transfer", "loan_payment", etc.
    val transferGroupId: String?,
    val transferDirection: String?, // "in", "out"
    val categoryId: Long?,
    val eventId: Long?,
    val wallet: WalletRef?,
    val relatedWallet: WalletRef?,
    val category: CategoryRef?,
    val event: EventRef?,
    val balanceAfter: Double? = null,
    val familyMemberId: Long? = null,
    val familyMemberName: String? = null,
    val pendingSync: Boolean = false,
) {
    val isTransfer: Boolean get() = transactionSubtype == "transfer"
    val effectiveType: String?
        get() = when {
            isTransfer -> null
            category?.type == "income" || category?.type == "expense" -> category.type
            else -> null
        }
}

/** A transaction draft parsed from a bank / e-wallet notification. */
data class AutoFillDraft(
    val id: String,
    val packageName: String,
    val appName: String,
    val amount: Long,
    val type: String, // "income", "expense"
    val note: String,
    val date: String, // ISO yyyy-MM-dd
    val createdAt: Long,
)

data class WalletRef(
    val id: Long,
    val name: String,
    val icon: String,
    val walletType: String,
)

data class CategoryRef(
    val id: Long,
    val name: String,
    val type: String,
    val icon: String,
)

data class EventRef(
    val id: Long,
    val name: String,
    val description: String?,
    val startDate: String?,
    val endDate: String?,
)

data class TransactionReport(
    val transactions: List<Transaction>,
    val totalAmount: Double,
)

data class TransactionFilters(
    val fromDate: String = "",
    val toDate: String = "",
    val walletId: Long? = null,
    val categoryId: Long? = null,
    val eventId: Long? = null,
    val minAmount: String = "",
    val maxAmount: String = "",
    val note: String = "",
    val type: String = "", // "", "income", "expense"
) {
    val activeFilterCount: Int
        get() = listOfNotNull(
            walletId,
            categoryId,
            eventId,
            minAmount.takeIf { it.isNotBlank() },
            maxAmount.takeIf { it.isNotBlank() },
            note.takeIf { it.isNotBlank() },
            type.takeIf { it.isNotBlank() },
        ).size
}

data class BudgetItem(
    val id: Long,
    val categoryId: Long,
    val amount: Double,
    val spent: Double,
    val remaining: Double,
    val category: Category,
)

data class MonthlyBudget(
    val month: String,
    val budgets: List<BudgetItem>,
    val totalBudget: Double,
    val totalSpent: Double,
    val totalRemaining: Double,
)

data class NotificationItem(
    val id: String,
    val type: String,
    val title: String,
    val message: String,
    val month: String? = null,
) {
    val readKey: String
        get() = listOf(id, title, message, month.orEmpty()).joinToString(separator = "\u001F") { "${it.length}:$it" }
}

data class AdminUser(
    val id: Long,
    val name: String,
    val email: String,
    val type: String,
    val createdAt: String? = null,
)

data class SplitMember(
    val id: String,
    val name: String,
)

data class SplitExpense(
    val id: String,
    val description: String,
    val amount: Long,
    val payerId: String,
    val createdAt: String,
)

data class SplitEvent(
    val id: String,
    val name: String,
    val createdAt: String,
    val members: List<SplitMember>,
    val expenses: List<SplitExpense>,
)

data class SplitSettlement(
    val fromMemberId: String,
    val toMemberId: String,
    val amount: Long,
)

data class SplitBalancesSummary(
    val totalSpent: Long,
    val fairShare: Long,
    val shares: Map<String, Long>,
    val paid: Map<String, Long>,
    val balances: Map<String, Long>,
    val transfers: List<SplitSettlement>,
)

data class SalaryInput(
    val salary: Long = 24_000_000L,
    val totalDay: Double = 19.0,
    val standardHours: Double = 192.0,
    val normalDays: Double = 19.0,
    val trialDays: Double = 0.0,
    val holidayWorkPay: Double = 0.0,
    val holidayHoursPerDay: Double = 12.0,
    val trialHolidayWorkDays: Double = 0.0,
    val annualLeave: Double = 1.0,
    val holidayOffWorkPay: Double = 0.0,
    val trialHolidayOffDays: Double = 0.0,
    val nightPay: Double = 10.0,
    val statutoryLeave: Double = 0.0,
    val nightAllowance: Long = 300_000L,
    val mealAllowance: Long = 45_000L,
    val parkingAllowance: Long = 300_000L,
    val hazardousAllowance: Long = 800_000L,
    val insuranceSalaryBase: Long = 24_000_000L,
    val healthInsuranceContribution: Double = 10.5,
    val numberOfDependents: Int = 0,
    val totalPersonalIncomeTaxDeductions: Long = 15_500_000L,
    val otherDeductions: Long = 0L,
    val otherAdditions: Long = 0L,
)

data class SalaryResult(
    val officialNormalDays: Double,
    val officialHolidayWorkDays: Double,
    val officialHolidayOffDays: Double,
    val probationSalary: Long,
    val normalSalary: Long,
    val holidayWorkSalary: Long,
    val holidayOffSalary: Long,
    val nightMoney: Long,
    val hazardousMoney: Long,
    val mealMoney: Long,
    val parkingMoney: Long,
    val totalMonthMoney: Long,
    val taxableIncomeMoney: Long,
    val taxableIncome: Long,
    val tax: Long,
    val healthInsuranceContributionMoney: Long,
    val totalTaxMoney: Long,
    val netSalary: Long,
)
