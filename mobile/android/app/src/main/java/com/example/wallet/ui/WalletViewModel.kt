package com.example.wallet.ui

import com.example.wallet.paymentSync
import com.example.wallet.data.model.CardReminder
import android.app.Application
import androidx.compose.runtime.Immutable
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.wallet.core.currentYearMonth
import com.example.wallet.core.monthDateRange
import com.example.wallet.core.toMonthString
import com.example.wallet.data.analytics.CreditCardSummary
import com.example.wallet.data.analytics.DashboardAnalytics
import com.example.wallet.data.analytics.FinanceAnalytics
import com.example.wallet.data.local.AppearanceSettings
import com.example.wallet.data.local.AppearanceStore
import com.example.wallet.data.local.SessionStore
import com.example.wallet.data.model.AdminUser
import com.example.wallet.data.model.WalletBalance
import com.example.wallet.data.model.Category
import com.example.wallet.data.model.CategoryNode
import com.example.wallet.data.model.Event
import com.example.wallet.data.model.MonthlyBudget
import com.example.wallet.data.model.NotificationItem
import com.example.wallet.data.model.SalaryInput
import com.example.wallet.data.model.SalaryResult
import com.example.wallet.data.model.SplitEvent
import com.example.wallet.data.model.SplitExpense
import com.example.wallet.data.model.SplitMember
import com.example.wallet.data.model.TelegramLink
import com.example.wallet.data.model.TelegramSettings
import com.example.wallet.data.model.ThemePreference
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.TransactionFilters
import com.example.wallet.data.model.UserSession
import com.example.wallet.data.model.Wallet
import com.example.wallet.data.model.WalletSummary
import com.example.wallet.data.remote.ApiClient
import com.example.wallet.data.remote.ApiException
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.YearMonth
import java.util.UUID

sealed interface ToastEvent {
    val message: String
    data class Success(override val message: String) : ToastEvent
    data class Error(override val message: String) : ToastEvent
    data class Info(override val message: String) : ToastEvent
}

@Immutable
data class BudgetDraftItem(
    val category: Category,
    val amountInput: String,
    val spent: Double,
)

@Immutable
data class WalletUiState(
    val session: UserSession? = null,
    val themePreference: ThemePreference = ThemePreference.SYSTEM,
    val appearance: AppearanceSettings = AppearanceSettings(),
    val authBusy: Boolean = false,
    val authError: String? = null,
    val authNotice: String? = null,

    // Global shared domain data
    val wallets: List<Wallet> = emptyList(),
    val allTransactions: List<Transaction> = emptyList(),
    val walletSummaries: List<WalletSummary> = emptyList(),
    val walletBalances: List<WalletBalance> = emptyList(),
    val walletBalancesLoaded: Boolean = false,
    val categories: List<Category> = emptyList(),
    val categoryTree: List<CategoryNode> = emptyList(),
    val events: List<Event> = emptyList(),
    val notifications: List<NotificationItem> = emptyList(),
    val seenNotificationKeys: Set<String> = emptySet(),

    // Dashboard
    val dashboardMonth: YearMonth = currentYearMonth(),
    val dashboardTransactions: List<Transaction> = emptyList(),
    val dashboardAnalytics: DashboardAnalytics? = null,
    val dashboardBudget: MonthlyBudget? = null,
    val dashboardLoading: Boolean = false,
    val dashboardError: String? = null,

    // Transactions tab
    val transactionFilters: TransactionFilters = defaultMonthFilters(currentYearMonth()),
    val filteredTransactions: List<Transaction> = emptyList(),
    val transactionsLoading: Boolean = false,
    val transactionsError: String? = null,

    // Credit cards
    val creditCardMonth: YearMonth = currentYearMonth(),

    // Budgets
    val budgetMonth: YearMonth = currentYearMonth(),
    val budgetDrafts: List<BudgetDraftItem> = emptyList(),
    val budgetExpenseCategories: List<Category> = emptyList(),
    val budgetDirty: Boolean = false,
    val budgetLoading: Boolean = false,
    val budgetError: String? = null,

    // Event detail
    val activeEvent: Event? = null,
    val activeEventTransactions: List<Transaction> = emptyList(),
    val eventDetailLoading: Boolean = false,
    val eventDetailError: String? = null,

    // Admin users
    val adminUsers: List<AdminUser> = emptyList(),
    val adminUsersLoading: Boolean = false,

    // Telegram integration
    val telegram: TelegramSettings = TelegramSettings(),
    val telegramLink: TelegramLink? = null,
    val telegramBusy: Boolean = false,
    val telegramMessage: String? = null,

    // Local utilities
    val splitEvents: List<SplitEvent> = emptyList(),
    val salaryInput: SalaryInput = SalaryInput(),
    val salaryResult: SalaryResult = FinanceAnalytics.calculateSalary(SalaryInput()),

    // Mutation indicator
    val mutating: Boolean = false,
) {
    val totalBalance: Double
        get() = walletSummaries.filter { it.wallet.includeInTotal }.sumOf { it.currentBalance }

    /** Server-computed wallet balance shown on the dashboard; null until loaded. */
    val currentWalletBalance: Double?
        get() = if (walletBalancesLoaded) walletBalances.filter { it.includeInTotal }.sumOf { it.currentBalance } else null

    val creditCardSummaries: List<CreditCardSummary>
        get() = FinanceAnalytics.buildCreditCardSummaries(
            wallets = wallets,
            transactions = allTransactions,
            month = creditCardMonth.toMonthString(),
        )

    val loanTransactions: List<Transaction>
        get() = allTransactions.filter { !it.loanType.isNullOrBlank() }

    val unreadNotificationCount: Int
        get() = notifications.count { it.readKey !in seenNotificationKeys }
}

private fun defaultMonthFilters(ym: YearMonth): TransactionFilters {
    val (from, to) = monthDateRange(ym.toMonthString())
    return TransactionFilters(fromDate = from, toDate = to)
}

class WalletViewModel(application: Application) : AndroidViewModel(application) {
    private val store = SessionStore(application.applicationContext)
    private val appearanceStore = AppearanceStore(application.applicationContext)

    private val initialSession = store.loadSession()
    private val _state = MutableStateFlow(
        WalletUiState(
            session = initialSession,
            themePreference = store.loadThemePreference(),
            appearance = appearanceStore.load(),
            splitEvents = store.loadSplitEvents(),
            seenNotificationKeys = initialSession
                ?.let { store.loadSeenNotificationKeys(it.id) }
                .orEmpty(),
        )
    )
    val state: StateFlow<WalletUiState> = _state.asStateFlow()

    private val _toasts = MutableSharedFlow<ToastEvent>(extraBufferCapacity = 12)
    val toasts: SharedFlow<ToastEvent> = _toasts.asSharedFlow()

    init {
        if (_state.value.session != null) {
            refreshAll()
        }
    }

    // ---- Auth ----

    fun clearAuthFeedback() {
        _state.update { it.copy(authError = null, authNotice = null) }
    }

    fun login(email: String, password: String) {
        viewModelScope.launch {
            _state.update { it.copy(authBusy = true, authError = null, authNotice = null) }
            try {
                val session = ApiClient.login(email.trim(), password)
                store.saveSession(session)
                _state.update {
                    it.copy(
                        session = session,
                        seenNotificationKeys = store.loadSeenNotificationKeys(session.id),
                        authBusy = false,
                    )
                }
                refreshAll()
            } catch (e: Exception) {
                _state.update {
                    it.copy(authBusy = false, authError = e.message ?: "Đăng nhập thất bại.")
                }
            }
        }
    }

    fun register(name: String, email: String, password: String, confirmPassword: String, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _state.update { it.copy(authBusy = true, authError = null, authNotice = null) }
            try {
                val msg = ApiClient.register(name.trim(), email.trim(), password, confirmPassword)
                _state.update { it.copy(authBusy = false, authNotice = msg) }
                onSuccess()
            } catch (e: Exception) {
                _state.update {
                    it.copy(authBusy = false, authError = e.message ?: "Đăng ký thất bại.")
                }
            }
        }
    }

    fun forgotPassword(email: String) {
        viewModelScope.launch {
            _state.update { it.copy(authBusy = true, authError = null, authNotice = null) }
            try {
                val msg = ApiClient.forgotPassword(email.trim())
                _state.update { it.copy(authBusy = false, authNotice = msg) }
            } catch (e: Exception) {
                _state.update {
                    it.copy(authBusy = false, authError = e.message ?: "Không thể gửi yêu cầu.")
                }
            }
        }
    }

    fun logout() {
        store.clearSession()
        _state.update {
            WalletUiState(
                session = null,
                themePreference = it.themePreference,
                appearance = it.appearance,
                splitEvents = it.splitEvents,
                salaryInput = it.salaryInput,
                salaryResult = it.salaryResult,
            )
        }
    }

    fun setThemePreference(preference: ThemePreference) {
        store.saveThemePreference(preference)
        _state.update { it.copy(themePreference = preference) }
    }

    fun updateAppearance(transform: (AppearanceSettings) -> AppearanceSettings) {
        val next = transform(_state.value.appearance)
        appearanceStore.save(next)
        _state.update { it.copy(appearance = next) }
    }

    /** Restores the web app defaults, including the quick-add button. */
    fun resetAppearance() {
        val defaults = AppearanceSettings()
        appearanceStore.save(defaults)
        _state.update { it.copy(appearance = defaults) }
    }

    // ---- Refreshing ----

    fun markNotificationsAsRead() {
        val current = _state.value
        val userId = current.session?.id ?: return
        val readKeys = current.seenNotificationKeys + current.notifications.map { it.readKey }
        store.saveSeenNotificationKeys(userId, readKeys)
        _state.update { it.copy(seenNotificationKeys = readKeys) }
    }

    fun refreshAll() {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update {
                it.copy(
                    dashboardLoading = true,
                    dashboardError = null,
                    transactionsLoading = true,
                    transactionsError = null,
                )
            }
            try {
                loadCoreData(token)
                loadDashboardData(token, _state.value.dashboardMonth)
                loadFilteredTransactions(token, _state.value.transactionFilters)
                loadBudgetData(token, _state.value.budgetMonth)
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải dữ liệu.") { msg ->
                    _state.update {
                        it.copy(
                            dashboardLoading = false,
                            dashboardError = msg,
                            transactionsLoading = false,
                            transactionsError = msg,
                        )
                    }
                }
            }
        }
    }

    private suspend fun loadCoreData(token: String) = coroutineScope {
        val walletsDef = async { ApiClient.getAllWallets(token) }
        val allTxDef = async { ApiClient.getTransactionReport(token).transactions }
        val categoriesDef = async { ApiClient.getAllCategories(token) }
        val eventsDef = async { ApiClient.getAllEvents(token) }
        val notifDef = async { runCatching { ApiClient.getNotifications(token) }.getOrDefault(emptyList()) }
        val balancesDef = async { runCatching { ApiClient.getWalletBalances(token) }.getOrNull() }

        val wallets = walletsDef.await()
        val allTx = allTxDef.await()
        val categories = categoriesDef.await()
        val events = eventsDef.await()
        val notifs = notifDef.await()
        val balances = balancesDef.await()

        val walletSummaries = FinanceAnalytics.getWalletBalanceSummaries(wallets, allTx)
        val tree = FinanceAnalytics.orderCategoriesAsTree(categories)

        _state.update {
            it.copy(
                wallets = wallets,
                allTransactions = allTx,
                walletSummaries = walletSummaries,
                walletBalances = balances.orEmpty(),
                walletBalancesLoaded = balances != null,
                categories = categories,
                categoryTree = tree,
                events = events,
                notifications = notifs,
            )
        }
    }

    // ---- Dashboard ----

    fun setDashboardMonth(month: YearMonth) {
        if (month.isAfter(currentYearMonth())) return
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(dashboardMonth = month, dashboardLoading = true, dashboardError = null) }
            try {
                loadDashboardData(token, month)
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải báo cáo tháng.") { msg ->
                    _state.update { it.copy(dashboardLoading = false, dashboardError = msg) }
                }
            }
        }
    }

    fun refreshDashboard() {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(dashboardLoading = true, dashboardError = null) }
            try {
                loadCoreData(token)
                loadDashboardData(token, _state.value.dashboardMonth)
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải lại tổng quan.") { msg ->
                    _state.update { it.copy(dashboardLoading = false, dashboardError = msg) }
                }
            }
        }
    }

    private suspend fun loadDashboardData(token: String, month: YearMonth) = coroutineScope {
        val monthStr = month.toMonthString()
        val (from, to) = monthDateRange(monthStr)
        val reportDef = async { ApiClient.getTransactionReport(token, TransactionFilters(fromDate = from, toDate = to)) }
        val budgetDef = async { runCatching { ApiClient.getBudget(token, monthStr) }.getOrNull() }

        val txs = reportDef.await().transactions
        val budget = budgetDef.await()
        val analytics = FinanceAnalytics.buildDashboardAnalytics(txs, month.lengthOfMonth())

        _state.update {
            it.copy(
                dashboardTransactions = txs,
                dashboardAnalytics = analytics,
                dashboardBudget = budget,
                dashboardLoading = false,
                dashboardError = null,
            )
        }
    }

    // ---- Transactions ----

    fun applyTransactionFilters(filters: TransactionFilters) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(transactionFilters = filters, transactionsLoading = true, transactionsError = null) }
            try {
                loadFilteredTransactions(token, filters)
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải danh sách giao dịch.") { msg ->
                    _state.update { it.copy(transactionsLoading = false, transactionsError = msg) }
                }
            }
        }
    }

    fun refreshTransactions() {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(transactionsLoading = true, transactionsError = null) }
            try {
                loadCoreData(token)
                loadFilteredTransactions(token, _state.value.transactionFilters)
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải lại giao dịch.") { msg ->
                    _state.update { it.copy(transactionsLoading = false, transactionsError = msg) }
                }
            }
        }
    }

    private suspend fun loadFilteredTransactions(token: String, filters: TransactionFilters) {
        val report = ApiClient.getTransactionReport(token, filters)
        val stateSnap = _state.value
        val withBalances = FinanceAnalytics.attachBalancesAfterTransactions(
            displayedTransactions = report.transactions,
            wallets = stateSnap.wallets,
            allTransactions = stateSnap.allTransactions,
        )
        _state.update {
            it.copy(
                filteredTransactions = withBalances,
                transactionsLoading = false,
                transactionsError = null,
            )
        }
    }

    suspend fun checkBudgetOverrun(
        categoryId: Long,
        amount: Long,
        date: String,
        editingTransaction: Transaction?,
    ): String? {
        val token = _state.value.session?.token ?: return null
        val category = _state.value.categories.firstOrNull { it.id == categoryId } ?: return null
        if (category.type != "expense") return null
        val month = date.take(7)
        val budgetData = runCatching { ApiClient.getBudget(token, month) }.getOrNull() ?: return null
        val item = budgetData.budgets.firstOrNull { it.categoryId == categoryId } ?: return null
        var spentBefore = item.spent
        if (editingTransaction != null &&
            editingTransaction.categoryId == categoryId &&
            editingTransaction.category?.type == "expense" &&
            editingTransaction.date.startsWith(month)
        ) {
            spentBefore = (spentBefore - editingTransaction.amount).coerceAtLeast(0.0)
        }
        val spentAfter = spentBefore + amount
        if (spentAfter > item.amount) {
            val exceeded = spentAfter - item.amount
            return "Sau khi lưu, danh mục ${category.name} sẽ chi ${com.example.wallet.core.formatMoney(spentAfter)}, vượt ngân sách ${com.example.wallet.core.formatMoney(exceeded)}. Bạn vẫn muốn lưu?"
        }
        return null
    }

    fun saveTransaction(
        editingId: Long?,
        walletId: Long,
        categoryId: Long,
        eventId: Long?,
        amount: Long,
        date: String,
        note: String,
        onComplete: () -> Unit,
    ) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                if (editingId == null) {
                    ApiClient.createTransaction(token, walletId, categoryId, eventId, amount, date, note)
                    emitToast(ToastEvent.Success("Đã thêm giao dịch mới."))
                } else {
                    ApiClient.updateTransaction(token, editingId, walletId, categoryId, eventId, amount, date, note)
                    emitToast(ToastEvent.Success("Đã cập nhật giao dịch."))
                }
                refreshAfterMutation(token)
                onComplete()
            } catch (e: Exception) {
                handleApiError(e, "Không thể lưu giao dịch.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    fun saveTransfer(
        editingId: Long?,
        fromWalletId: Long,
        toWalletId: Long,
        amount: Long,
        date: String,
        note: String,
        onComplete: () -> Unit,
    ) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                if (editingId == null) {
                    ApiClient.createTransfer(token, fromWalletId, toWalletId, amount, date, note)
                    emitToast(ToastEvent.Success("Đã chuyển tiền giữa hai ví."))
                } else {
                    ApiClient.updateTransfer(token, editingId, fromWalletId, toWalletId, amount, date, note)
                    emitToast(ToastEvent.Success("Đã cập nhật giao dịch chuyển tiền."))
                }
                refreshAfterMutation(token)
                onComplete()
            } catch (e: Exception) {
                handleApiError(e, "Không thể chuyển tiền.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    fun deleteTransactions(ids: List<Long>) {
        if (ids.isEmpty()) return
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                ApiClient.bulkDeleteTransactions(token, ids)
                emitToast(ToastEvent.Success("Đã xóa ${ids.size} giao dịch."))
                refreshAfterMutation(token)
            } catch (e: Exception) {
                handleApiError(e, "Không thể xóa giao dịch.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    // ---- Wallets & Credit Cards ----

    fun setCreditCardMonth(month: YearMonth) {
        if (month.isAfter(currentYearMonth())) return
        _state.update { it.copy(creditCardMonth = month) }
    }

    fun saveWallet(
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
    ) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                val effectiveCreditLimit = if (walletType == "credit_card") creditLimit else null
                if (editingSummary == null) {
                    ApiClient.createWallet(token, name, openingAmount, walletType, effectiveCreditLimit, reminder, includeInTotal, icon)
                    emitToast(ToastEvent.Success("Đã thêm ví mới."))
                } else {
                    val amountToSend = if (openingAmountModified) {
                        openingAmount + editingSummary.transferNetAmount.toLong()
                    } else {
                        null
                    }
                    ApiClient.updateWallet(
                        token = token,
                        id = editingSummary.wallet.id,
                        name = name,
                        amount = amountToSend,
                        walletType = walletType,
                        creditLimit = effectiveCreditLimit,
                        reminder = reminder,
                        previousReminder = editingSummary.wallet.cardReminder,
                        includeInTotal = includeInTotal,
                        icon = icon,
                    )
                    emitToast(ToastEvent.Success("Đã cập nhật ví."))
                }
                if (reminder != editingSummary?.wallet?.cardReminder) getApplication<Application>().paymentSync()
                refreshAfterMutation(token)
                onComplete()
            } catch (e: Exception) {
                handleApiError(e, "Không thể lưu ví.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    fun deleteWallets(ids: List<Long>) {
        if (ids.isEmpty()) return
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                ApiClient.bulkDeleteWallets(token, ids)
                emitToast(ToastEvent.Success("Đã xóa ${ids.size} ví."))
                refreshAfterMutation(token)
            } catch (e: Exception) {
                handleApiError(e, "Không thể xóa ví.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    // ---- Categories ----

    fun saveCategory(
        editingId: Long?,
        name: String,
        type: String,
        icon: String,
        parentId: Long?,
        onComplete: () -> Unit,
    ) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                if (editingId == null) {
                    ApiClient.createCategory(token, name, type, icon, parentId)
                    emitToast(ToastEvent.Success("Đã thêm danh mục mới."))
                } else {
                    ApiClient.updateCategory(token, editingId, name, type, icon, parentId)
                    emitToast(ToastEvent.Success("Đã cập nhật danh mục."))
                }
                refreshAfterMutation(token)
                onComplete()
            } catch (e: Exception) {
                handleApiError(e, "Không thể lưu danh mục.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    fun deleteCategories(ids: List<Long>) {
        if (ids.isEmpty()) return
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                ApiClient.bulkDeleteCategories(token, ids)
                emitToast(ToastEvent.Success("Đã xóa ${ids.size} danh mục."))
                refreshAfterMutation(token)
            } catch (e: Exception) {
                handleApiError(e, "Không thể xóa danh mục.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    // ---- Budgets ----

    fun setBudgetMonth(month: YearMonth) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(budgetMonth = month, budgetLoading = true, budgetError = null) }
            try {
                loadBudgetData(token, month)
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải ngân sách.") { msg ->
                    _state.update { it.copy(budgetLoading = false, budgetError = msg) }
                }
            }
        }
    }

    fun refreshBudgets() {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(budgetLoading = true, budgetError = null) }
            try {
                loadBudgetData(token, _state.value.budgetMonth)
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải lại ngân sách.") { msg ->
                    _state.update { it.copy(budgetLoading = false, budgetError = msg) }
                }
            }
        }
    }

    private suspend fun loadBudgetData(token: String, month: YearMonth) = coroutineScope {
        val budgetDef = async { ApiClient.getBudget(token, month.toMonthString()) }
        val catsDef = async { ApiClient.getBudgetCategories(token) }

        val budget = budgetDef.await()
        val cats = catsDef.await()
        val drafts = budget.budgets.map {
            BudgetDraftItem(
                category = it.category,
                amountInput = it.amount.toLong().toString(),
                spent = it.spent,
            )
        }
        _state.update {
            it.copy(
                budgetDrafts = drafts,
                budgetExpenseCategories = cats,
                budgetDirty = false,
                budgetLoading = false,
                budgetError = null,
            )
        }
    }

    fun addBudgetDraft(category: Category, amount: Long) {
        _state.update { state ->
            if (state.budgetDrafts.any { it.category.id == category.id }) return@update state
            state.copy(
                budgetDrafts = state.budgetDrafts + BudgetDraftItem(category, amount.toString(), 0.0),
                budgetDirty = true,
            )
        }
    }

    fun updateBudgetDraftAmount(categoryId: Long, amountInput: String) {
        _state.update { state ->
            state.copy(
                budgetDrafts = state.budgetDrafts.map {
                    if (it.category.id == categoryId) it.copy(amountInput = amountInput) else it
                },
                budgetDirty = true,
            )
        }
    }

    fun removeBudgetDraft(categoryId: Long) {
        _state.update { state ->
            state.copy(
                budgetDrafts = state.budgetDrafts.filterNot { it.category.id == categoryId },
                budgetDirty = true,
            )
        }
    }

    fun saveBudgets() {
        val token = _state.value.session?.token ?: return
        val drafts = _state.value.budgetDrafts
        val items = drafts.mapNotNull { draft ->
            val amt = draft.amountInput.toLongOrNull() ?: return@mapNotNull null
            if (amt <= 0L) return@mapNotNull null
            draft.category.id to amt
        }
        if (items.size != drafts.size) {
            emitToast(ToastEvent.Error("Mỗi danh mục cần ngân sách lớn hơn 0."))
            return
        }
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                val month = _state.value.budgetMonth
                val saved = ApiClient.replaceBudget(token, month.toMonthString(), items)
                val newDrafts = saved.budgets.map {
                    BudgetDraftItem(it.category, it.amount.toLong().toString(), it.spent)
                }
                _state.update {
                    it.copy(
                        budgetDrafts = newDrafts,
                        budgetDirty = false,
                        dashboardBudget = if (it.dashboardMonth == month) saved else it.dashboardBudget,
                    )
                }
                emitToast(ToastEvent.Success("Đã lưu ngân sách tháng ${month.toMonthString()}."))
                runCatching { ApiClient.getNotifications(token) }.getOrNull()?.let { notifs ->
                    _state.update { it.copy(notifications = notifs) }
                }
            } catch (e: Exception) {
                handleApiError(e, "Không thể lưu ngân sách.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    fun copyPreviousBudget() {
        val token = _state.value.session?.token ?: return
        val month = _state.value.budgetMonth
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                val copied = ApiClient.copyPreviousBudget(token, month.toMonthString())
                val newDrafts = copied.budgets.map {
                    BudgetDraftItem(it.category, it.amount.toLong().toString(), it.spent)
                }
                _state.update {
                    it.copy(
                        budgetDrafts = newDrafts,
                        budgetDirty = false,
                        dashboardBudget = if (it.dashboardMonth == month) copied else it.dashboardBudget,
                    )
                }
                emitToast(ToastEvent.Success("Đã sao chép ngân sách từ tháng trước."))
            } catch (e: Exception) {
                handleApiError(e, "Không thể sao chép ngân sách.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    fun clearMonthBudgets() {
        val token = _state.value.session?.token ?: return
        val month = _state.value.budgetMonth
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                ApiClient.deleteMonthBudget(token, month.toMonthString())
                _state.update {
                    it.copy(
                        budgetDrafts = emptyList(),
                        budgetDirty = false,
                        dashboardBudget = if (it.dashboardMonth == month) null else it.dashboardBudget,
                    )
                }
                emitToast(ToastEvent.Success("Đã xóa ngân sách tháng ${month.toMonthString()}."))
            } catch (e: Exception) {
                handleApiError(e, "Không thể xóa ngân sách.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    // ---- Events ----

    fun saveEvent(
        editingId: Long?,
        name: String,
        description: String?,
        startDate: String?,
        endDate: String?,
        isCompleted: Boolean,
        onComplete: () -> Unit,
    ) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                if (editingId == null) {
                    ApiClient.createEvent(token, name, description, startDate, endDate, isCompleted)
                    emitToast(ToastEvent.Success("Đã tạo sự kiện mới."))
                } else {
                    ApiClient.updateEvent(token, editingId, name, description, startDate, endDate, isCompleted)
                    emitToast(ToastEvent.Success("Đã cập nhật sự kiện."))
                }
                refreshAfterMutation(token)
                _state.value.activeEvent?.id?.takeIf { it == editingId }?.let { loadEventDetail(it) }
                onComplete()
            } catch (e: Exception) {
                handleApiError(e, "Không thể lưu sự kiện.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    fun deleteEvent(eventId: Long) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                ApiClient.deleteEvent(token, eventId)
                emitToast(ToastEvent.Success("Đã xóa sự kiện."))
                refreshAfterMutation(token)
            } catch (e: Exception) {
                handleApiError(e, "Không thể xóa sự kiện.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    fun loadEventDetail(eventId: Long) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(eventDetailLoading = true, eventDetailError = null) }
            try {
                coroutineScope {
                    val eventDef = async { ApiClient.getEvent(token, eventId) }
                    val txDef = async { ApiClient.getTransactionReport(token, TransactionFilters(eventId = eventId)) }
                    _state.update {
                        it.copy(
                            activeEvent = eventDef.await(),
                            activeEventTransactions = txDef.await().transactions,
                            eventDetailLoading = false,
                        )
                    }
                }
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải chi tiết sự kiện.") { msg ->
                    _state.update { it.copy(eventDetailLoading = false, eventDetailError = msg) }
                }
            }
        }
    }

    // ---- Loans ----

    fun completeLoan(transaction: Transaction) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                val (_, repayment) = ApiClient.completeLoan(token, transaction.id)
                emitToast(
                    ToastEvent.Success(
                        if (repayment != null) "Đã tạo giao dịch hoàn trả và tất toán khoản vay."
                        else "Khoản vay đã được tất toán."
                    )
                )
                refreshAfterMutation(token)
            } catch (e: Exception) {
                handleApiError(e, "Không thể cập nhật trạng thái khoản vay.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    // ---- Settings & Admin ----

    fun loadTelegramSettings() {
        refreshTelegramSettings(polling = false)
    }

    fun pollTelegramSettings() {
        refreshTelegramSettings(polling = true)
    }

    private fun refreshTelegramSettings(polling: Boolean) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            if (!polling) _state.update { it.copy(telegramMessage = null) }
            try {
                val settings = ApiClient.getTelegramSettings(token)
                _state.update { current ->
                    if (polling && !settings.connected) current
                    else current.copy(
                        telegram = settings,
                        telegramLink = if (settings.connected) null else current.telegramLink,
                        telegramMessage = if (polling && settings.connected) "Telegram đã kết nối thành công." else current.telegramMessage,
                    )
                }
            } catch (e: Exception) {
                if (!polling) handleApiError(e, "Không tải được trạng thái Telegram.") {
                    _state.update { current -> current.copy(telegramMessage = it) }
                }
            }
        }
    }

    fun updateTelegram(transform: (TelegramSettings) -> TelegramSettings) {
        _state.update { it.copy(telegram = transform(it.telegram)) }
    }

    fun clearTelegramMessage() {
        _state.update { it.copy(telegramMessage = null) }
    }

    fun saveTelegramSettings() {
        val token = _state.value.session?.token ?: return
        val current = _state.value.telegram
        val walletId = current.walletId
        val expenseCategoryId = current.expenseCategoryId
        val incomeCategoryId = current.incomeCategoryId
        if (walletId == null || expenseCategoryId == null || incomeCategoryId == null) {
            _state.update { it.copy(telegramMessage = "Hãy chọn ví và danh mục thu, chi mặc định.") }
            return
        }
        viewModelScope.launch {
            _state.update { it.copy(telegramBusy = true, telegramMessage = null) }
            try {
                ApiClient.saveTelegramSettings(token, walletId, expenseCategoryId, incomeCategoryId)
                _state.update { it.copy(telegramMessage = "Đã lưu thiết lập Telegram.") }
            } catch (e: Exception) {
                handleApiError(e, "Không lưu được thiết lập Telegram.") {
                    _state.update { current -> current.copy(telegramMessage = it) }
                }
            } finally {
                _state.update { it.copy(telegramBusy = false) }
            }
        }
    }

    fun createTelegramLink() {
        val token = _state.value.session?.token ?: return
        val current = _state.value.telegram
        val walletId = current.walletId
        val expenseCategoryId = current.expenseCategoryId
        val incomeCategoryId = current.incomeCategoryId
        if (walletId == null || expenseCategoryId == null || incomeCategoryId == null) {
            _state.update { it.copy(telegramMessage = "Hãy lưu ví và danh mục mặc định trước khi kết nối.") }
            return
        }
        viewModelScope.launch {
            _state.update { it.copy(telegramBusy = true, telegramMessage = null) }
            try {
                ApiClient.saveTelegramSettings(token, walletId, expenseCategoryId, incomeCategoryId)
                val link = ApiClient.createTelegramLink(token)
                _state.update { it.copy(telegramLink = link) }
            } catch (e: Exception) {
                handleApiError(e, "Không tạo được liên kết Telegram.") {
                    _state.update { current -> current.copy(telegramMessage = it) }
                }
            } finally {
                _state.update { it.copy(telegramBusy = false) }
            }
        }
    }

    fun disconnectTelegram() {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(telegramBusy = true, telegramMessage = null) }
            try {
                ApiClient.disconnectTelegram(token)
                _state.update {
                    it.copy(
                        telegram = it.telegram.copy(connected = false),
                        telegramLink = null,
                        telegramMessage = "Đã ngắt kết nối Telegram.",
                    )
                }
            } catch (e: Exception) {
                handleApiError(e, "Không ngắt được kết nối Telegram.") {
                    _state.update { current -> current.copy(telegramMessage = it) }
                }
            } finally {
                _state.update { it.copy(telegramBusy = false) }
            }
        }
    }

    fun resetAllFinancialData(onComplete: () -> Unit) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                val msg = ApiClient.resetUserData(token)
                emitToast(ToastEvent.Success(msg))
                refreshAfterMutation(token)
                onComplete()
            } catch (e: Exception) {
                handleApiError(e, "Không thể xóa dữ liệu tài chính.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    fun loadAdminUsers(search: String = "") {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(adminUsersLoading = true) }
            try {
                val users = ApiClient.getAdminUsers(token, search)
                _state.update { it.copy(adminUsers = users, adminUsersLoading = false) }
            } catch (e: Exception) {
                _state.update { it.copy(adminUsersLoading = false) }
                handleApiError(e, "Không thể tải danh sách người dùng.") { emitToast(ToastEvent.Error(it)) }
            }
        }
    }

    fun saveAdminUser(editingId: Long?, name: String, email: String, password: String?, onComplete: () -> Unit) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                if (editingId == null) {
                    ApiClient.createAdminUser(token, name.trim(), email.trim(), password.orEmpty())
                    emitToast(ToastEvent.Success("Đã tạo tài khoản người dùng."))
                } else {
                    ApiClient.updateAdminUser(token, editingId, name.trim(), email.trim(), password)
                    emitToast(ToastEvent.Success("Đã cập nhật tài khoản."))
                }
                loadAdminUsers()
                onComplete()
            } catch (e: Exception) {
                handleApiError(e, "Không thể lưu tài khoản.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    fun deleteAdminUser(userId: Long) {
        val token = _state.value.session?.token ?: return
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                ApiClient.deleteAdminUser(token, userId)
                emitToast(ToastEvent.Success("Đã xóa tài khoản người dùng."))
                loadAdminUsers()
            } catch (e: Exception) {
                handleApiError(e, "Không thể xóa tài khoản.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    // ---- Split Expenses (Local) ----

    fun createSplitEvent(name: String): String {
        val id = UUID.randomUUID().toString()
        val event = SplitEvent(
            id = id,
            name = name.trim(),
            createdAt = Instant.now().toString(),
            members = emptyList(),
            expenses = emptyList(),
        )
        updateSplitEvents { listOf(event) + it }
        return id
    }

    fun deleteSplitEvent(eventId: String) {
        updateSplitEvents { it.filterNot { e -> e.id == eventId } }
    }

    fun addSplitMember(eventId: String, name: String): Boolean {
        val trimmed = name.trim()
        if (trimmed.isEmpty()) return false
        val target = _state.value.splitEvents.firstOrNull { it.id == eventId } ?: return false
        if (target.members.any { it.name.equals(trimmed, ignoreCase = true) }) {
            emitToast(ToastEvent.Error("Thành viên này đã có trong nhóm."))
            return false
        }
        val member = SplitMember(id = UUID.randomUUID().toString(), name = trimmed)
        updateSplitEvents { events ->
            events.map { ev ->
                if (ev.id != eventId) ev
                else {
                    val updatedExpenses = if (ev.members.isEmpty()) {
                        ev.expenses.map { if (it.payerId.isBlank()) it.copy(payerId = member.id) else it }
                    } else ev.expenses
                    ev.copy(members = ev.members + member, expenses = updatedExpenses)
                }
            }
        }
        return true
    }

    fun removeSplitMember(eventId: String, memberId: String) {
        val target = _state.value.splitEvents.firstOrNull { it.id == eventId } ?: return
        val replacement = target.members.firstOrNull { it.id != memberId }
        val hasPaid = target.expenses.any { it.payerId == memberId }
        if (hasPaid && replacement == null) {
            emitToast(ToastEvent.Error("Hãy xóa các khoản chi của thành viên này trước khi xóa thành viên cuối cùng."))
            return
        }
        updateSplitEvents { events ->
            events.map { ev ->
                if (ev.id != eventId) ev
                else ev.copy(
                    members = ev.members.filterNot { it.id == memberId },
                    expenses = ev.expenses.map { ex ->
                        if (ex.payerId == memberId && replacement != null) ex.copy(payerId = replacement.id) else ex
                    },
                )
            }
        }
    }

    fun addSplitExpense(eventId: String, description: String, amount: Long, payerId: String) {
        val expense = SplitExpense(
            id = UUID.randomUUID().toString(),
            description = description.trim(),
            amount = amount,
            payerId = payerId,
            createdAt = Instant.now().toString(),
        )
        updateSplitEvents { events ->
            events.map { ev ->
                if (ev.id == eventId) ev.copy(expenses = ev.expenses + expense) else ev
            }
        }
    }

    fun removeSplitExpense(eventId: String, expenseId: String) {
        updateSplitEvents { events ->
            events.map { ev ->
                if (ev.id == eventId) ev.copy(expenses = ev.expenses.filterNot { it.id == expenseId }) else ev
            }
        }
    }

    private fun updateSplitEvents(transform: (List<SplitEvent>) -> List<SplitEvent>) {
        val updated = transform(_state.value.splitEvents)
        store.saveSplitEvents(updated)
        _state.update { it.copy(splitEvents = updated) }
    }

    // ---- Salary Calculator (Local) ----

    fun updateSalaryInput(transform: (SalaryInput) -> SalaryInput) {
        val nextInput = transform(_state.value.salaryInput)
        val result = FinanceAnalytics.calculateSalary(nextInput)
        _state.update { it.copy(salaryInput = nextInput, salaryResult = result) }
    }

    fun resetSalaryInput() {
        val defaultInput = SalaryInput()
        _state.update {
            it.copy(
                salaryInput = defaultInput,
                salaryResult = FinanceAnalytics.calculateSalary(defaultInput),
            )
        }
    }

    // ---- Helpers ----

    private suspend fun refreshAfterMutation(token: String) {
        loadCoreData(token)
        loadDashboardData(token, _state.value.dashboardMonth)
        loadFilteredTransactions(token, _state.value.transactionFilters)
        loadBudgetData(token, _state.value.budgetMonth)
        _state.value.activeEvent?.id?.let { eventId ->
            runCatching { loadEventDetail(eventId) }
        }
    }

    private fun handleApiError(e: Exception, fallback: String, onMessage: (String) -> Unit) {
        if (e is ApiException && e.code == 401) {
            emitToast(ToastEvent.Error("Phiên đăng nhập đã hết hạn."))
            logout()
            return
        }
        onMessage(e.message?.takeIf { it.isNotBlank() } ?: fallback)
    }

    private fun emitToast(event: ToastEvent) {
        _toasts.tryEmit(event)
    }
}
