package com.example.wallet.ui

import com.example.wallet.paymentSync
import com.example.wallet.scheduleOfflineSync
import com.example.wallet.data.model.CardReminder
import android.app.Application
import android.content.SharedPreferences
import androidx.compose.runtime.Immutable
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.wallet.core.currentYearMonth
import com.example.wallet.core.matchesFilters
import com.example.wallet.core.monthDateRange
import com.example.wallet.core.sortTransactionsNewestFirst
import com.example.wallet.core.toMonthString
import com.example.wallet.data.analytics.CreditCardSummary
import com.example.wallet.data.analytics.DashboardAnalytics
import com.example.wallet.data.analytics.FinanceAnalytics
import com.example.wallet.data.local.AppearanceSettings
import com.example.wallet.data.local.AppearanceStore
import com.example.wallet.data.local.AutoFillStore
import com.example.wallet.data.local.NetworkMonitor
import com.example.wallet.data.local.OfflineCacheData
import com.example.wallet.data.local.OfflineCacheStore
import com.example.wallet.data.local.PendingTransaction
import com.example.wallet.data.local.PendingTransactionStore
import com.example.wallet.data.local.PendingTransactionSyncer
import com.example.wallet.data.local.SessionStore
import com.example.wallet.data.model.AdminUser
import com.example.wallet.data.model.AppLanguage
import com.example.wallet.data.model.AutoFillDraft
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
import kotlinx.coroutines.flow.collect
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.io.IOException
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
    val language: AppLanguage = AppLanguage.VI,
    val themePreference: ThemePreference = ThemePreference.SYSTEM,
    val appearance: AppearanceSettings = AppearanceSettings(),
    val authBusy: Boolean = false,
    val authError: String? = null,
    val authNotice: String? = null,
    val confirmGoogleLink: Boolean = false,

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

    // Connectivity, offline queue & auto-fill
    val isOnline: Boolean = true,
    val pendingTransactions: List<PendingTransaction> = emptyList(),
    val pendingAutoFills: List<AutoFillDraft> = emptyList(),
    val autoFillEnabled: Boolean = true,
    val cacheSavedAt: Long? = null,

    // Mutation indicator
    val mutating: Boolean = false,
) {
    val pendingSyncCount: Int
        get() = pendingTransactions.size

    val hasCachedData: Boolean
        get() = wallets.isNotEmpty() || allTransactions.isNotEmpty()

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
    private val appContext = application.applicationContext
    private val store = SessionStore(appContext)
    private val appearanceStore = AppearanceStore(appContext)
    private val autoFillStore = AutoFillStore(appContext)
    private val pendingStore = PendingTransactionStore(appContext)
    private val cacheStore = OfflineCacheStore(appContext)
    private val networkMonitor = NetworkMonitor(appContext)

    private val initialSession = store.loadSession()
    private val _state = MutableStateFlow(buildInitialState())
    val state: StateFlow<WalletUiState> = _state.asStateFlow()

    private val autoFillListener = SharedPreferences.OnSharedPreferenceChangeListener { _, key ->
        if (key == null || key == AutoFillStore.KEY_PENDING || key == AutoFillStore.KEY_ENABLED) {
            val pending = autoFillStore.loadPending()
            val enabled = autoFillStore.isEnabled()
            _state.update { it.copy(pendingAutoFills = pending, autoFillEnabled = enabled) }
        }
    }

    private val _toasts = MutableSharedFlow<ToastEvent>(extraBufferCapacity = 12)
    val toasts: SharedFlow<ToastEvent> = _toasts.asSharedFlow()

    init {
        autoFillStore.registerListener(autoFillListener)
        viewModelScope.launch {
            networkMonitor.observe().collect { online ->
                val wasOnline = _state.value.isOnline
                if (wasOnline == online) return@collect
                _state.update { it.copy(isOnline = online) }
                if (online) handleBackOnline()
            }
        }
        if (_state.value.session != null) {
            if (_state.value.isOnline && _state.value.pendingTransactions.isNotEmpty()) {
                viewModelScope.launch {
                    performPendingSync(showToast = true, refreshAfter = false)
                    refreshAll()
                }
            } else {
                refreshAll()
            }
        }
    }

    override fun onCleared() {
        autoFillStore.unregisterListener(autoFillListener)
        super.onCleared()
    }

    private fun buildInitialState(): WalletUiState {
        val session = initialSession
        val cache = session?.let { cacheStore.load(it.id) }
        val pending = session?.let { pendingStore.load(it.id) }.orEmpty()
        val allTx = combineTransactions(cache?.transactions.orEmpty(), pending)
        val wallets = cache?.wallets.orEmpty()
        val categories = cache?.categories.orEmpty()
        val events = cache?.events.orEmpty()
        val balances = cache?.walletBalances.orEmpty()
        val dashboardMonth = currentYearMonth()
        val filters = defaultMonthFilters(currentYearMonth())
        val dashboardTx = transactionsForMonth(allTx, dashboardMonth)

        return WalletUiState(
            session = session,
            language = store.loadLanguage(),
            themePreference = store.loadThemePreference(),
            appearance = appearanceStore.load(),
            splitEvents = store.loadSplitEvents(),
            seenNotificationKeys = session
                ?.let { store.loadSeenNotificationKeys(it.id) }
                .orEmpty(),
            wallets = wallets,
            allTransactions = allTx,
            walletSummaries = FinanceAnalytics.getWalletBalanceSummaries(wallets, allTx),
            walletBalances = balances,
            walletBalancesLoaded = cache != null,
            categories = categories,
            categoryTree = FinanceAnalytics.orderCategoriesAsTree(categories),
            events = events,
            dashboardMonth = dashboardMonth,
            dashboardTransactions = dashboardTx,
            dashboardAnalytics = FinanceAnalytics.buildDashboardAnalytics(dashboardTx, dashboardMonth.lengthOfMonth()),
            transactionFilters = filters,
            filteredTransactions = filteredFrom(allTx, wallets, filters),
            isOnline = networkMonitor.isOnline,
            pendingTransactions = pending,
            pendingAutoFills = autoFillStore.loadPending(),
            autoFillEnabled = autoFillStore.isEnabled(),
            cacheSavedAt = cache?.savedAt,
        )
    }

    private fun combineTransactions(
        serverTransactions: List<Transaction>,
        pending: List<PendingTransaction>,
    ): List<Transaction> =
        serverTransactions.filterNot { it.pendingSync } + pending.map { it.toTransaction() }

    private fun transactionsForMonth(transactions: List<Transaction>, month: YearMonth): List<Transaction> {
        val key = month.toMonthString()
        return transactions.filter { it.date.take(7) == key }
    }

    private fun filteredFrom(
        allTransactions: List<Transaction>,
        wallets: List<Wallet>,
        filters: TransactionFilters,
    ): List<Transaction> {
        val matched = sortTransactionsNewestFirst(allTransactions.filter { it.matchesFilters(filters) })
        return if (wallets.isNotEmpty()) {
            FinanceAnalytics.attachBalancesAfterTransactions(
                displayedTransactions = matched,
                wallets = wallets,
                allTransactions = allTransactions,
            )
        } else {
            matched
        }
    }

    private fun applyPendingState(state: WalletUiState, pending: List<PendingTransaction>): WalletUiState {
        val base = state.allTransactions.filterNot { it.pendingSync }
        val combined = combineTransactions(base, pending)
        val dashboardTx = transactionsForMonth(combined, state.dashboardMonth)
        return state.copy(
            pendingTransactions = pending,
            allTransactions = combined,
            walletSummaries = FinanceAnalytics.getWalletBalanceSummaries(state.wallets, combined),
            filteredTransactions = filteredFrom(combined, state.wallets, state.transactionFilters),
            dashboardTransactions = dashboardTx,
            dashboardAnalytics = FinanceAnalytics.buildDashboardAnalytics(dashboardTx, state.dashboardMonth.lengthOfMonth()),
        )
    }

    // ---- Auth ----

    fun clearAuthFeedback() {
        _state.update { it.copy(authError = null, authNotice = null, confirmGoogleLink = false) }
    }

    fun login(email: String, password: String) {
        authenticate { ApiClient.login(email.trim(), password) }
    }

    fun googleLogin(credential: String, password: String?) {
        authenticate(google = true) { ApiClient.googleLogin(credential, password) }
    }

    private fun authenticate(google: Boolean = false, signIn: suspend () -> UserSession) {
        viewModelScope.launch {
            _state.update { it.copy(authBusy = true, authError = null, authNotice = null) }
            try {
                val session = signIn()
                store.saveSession(session)
                _state.update {
                    it.copy(
                        session = session,
                        confirmGoogleLink = false,
                        seenNotificationKeys = store.loadSeenNotificationKeys(session.id),
                        authBusy = false,
                    )
                }
                refreshAll()
            } catch (e: Exception) {
                _state.update {
                    it.copy(authBusy = false, authError = e.message ?: "Đăng nhập thất bại.",
                        confirmGoogleLink = google && e is ApiException && e.code == 409)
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
        autoFillStore.clearPending()
        appContext.scheduleOfflineSync()
        _state.update {
            WalletUiState(
                session = null,
                language = it.language,
                themePreference = it.themePreference,
                appearance = it.appearance,
                splitEvents = it.splitEvents,
                salaryInput = it.salaryInput,
                salaryResult = it.salaryResult,
                isOnline = networkMonitor.isOnline,
                pendingAutoFills = emptyList(),
                autoFillEnabled = autoFillStore.isEnabled(),
            )
        }
    }

    fun setThemePreference(preference: ThemePreference) {
        store.saveThemePreference(preference)
        _state.update { it.copy(themePreference = preference) }
    }

    fun setLanguage(language: AppLanguage) {
        store.saveLanguage(language)
        _state.update { it.copy(language = language) }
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
        val session = _state.value.session ?: return
        val token = session.token
        if (!networkMonitor.isOnline) {
            hydrateOfflineState()
            return
        }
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
                loadCoreData(session)
                loadDashboardData(token, _state.value.dashboardMonth)
                loadFilteredTransactions(token, _state.value.transactionFilters)
                loadBudgetData(token, _state.value.budgetMonth)
            } catch (e: IOException) {
                hydrateOfflineState()
                return@launch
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
                return@launch
            }
            val current = _state.value
            if (current.isOnline && current.session?.id == session.id &&
                pendingStore.load(session.id).isNotEmpty()) {
                performPendingSync(showToast = true, refreshAfter = true)
            }
        }
    }

    private suspend fun loadCoreData(session: UserSession) {
        val token = session.token
        coroutineScope {
            val walletsDef = async { ApiClient.getAllWallets(token) }
            val allTxDef = async { ApiClient.getTransactionReport(token).transactions }
            val categoriesDef = async { ApiClient.getAllCategories(token) }
            val eventsDef = async { ApiClient.getAllEvents(token) }
            val notifDef = async { runCatching { ApiClient.getNotifications(token) }.getOrDefault(emptyList()) }
            val balancesDef = async { runCatching { ApiClient.getWalletBalances(token) }.getOrNull() }

            val wallets = walletsDef.await()
            val serverTransactions = allTxDef.await()
            val categories = categoriesDef.await()
            val events = eventsDef.await()
            val notifs = notifDef.await()
            val balances = balancesDef.await()

            val pending = pendingStore.load(session.id)
            val combinedTransactions = combineTransactions(serverTransactions, pending)
            val walletSummaries = FinanceAnalytics.getWalletBalanceSummaries(wallets, combinedTransactions)
            val tree = FinanceAnalytics.orderCategoriesAsTree(categories)
            cacheStore.save(
                userId = session.id,
                wallets = wallets,
                categories = categories,
                events = events,
                transactions = serverTransactions,
                walletBalances = balances.orEmpty(),
            )
            val savedAt = cacheStore.load(session.id)?.savedAt ?: System.currentTimeMillis()

            _state.update {
                it.copy(
                    wallets = wallets,
                    allTransactions = combinedTransactions,
                    pendingTransactions = pending,
                    walletSummaries = walletSummaries,
                    walletBalances = balances.orEmpty(),
                    walletBalancesLoaded = balances != null,
                    categories = categories,
                    categoryTree = tree,
                    events = events,
                    notifications = notifs,
                    cacheSavedAt = savedAt,
                )
            }
        }
    }

    private fun hydrateOfflineState() {
        val session = _state.value.session ?: return
        val cache: OfflineCacheData? = cacheStore.load(session.id)
        val pending = pendingStore.load(session.id)
        _state.update { state ->
            val wallets = cache?.wallets ?: state.wallets
            val categories = cache?.categories ?: state.categories
            val events = cache?.events ?: state.events
            val serverTx = cache?.transactions ?: state.allTransactions.filterNot { it.pendingSync }
            val combined = combineTransactions(serverTx, pending)
            val dashboardMonth = state.dashboardMonth
            val dashboardTx = transactionsForMonth(combined, dashboardMonth)
            state.copy(
                wallets = wallets,
                allTransactions = combined,
                pendingTransactions = pending,
                walletSummaries = FinanceAnalytics.getWalletBalanceSummaries(wallets, combined),
                walletBalances = cache?.walletBalances ?: state.walletBalances,
                walletBalancesLoaded = cache != null || state.walletBalancesLoaded,
                categories = categories,
                categoryTree = FinanceAnalytics.orderCategoriesAsTree(categories),
                events = events,
                cacheSavedAt = cache?.savedAt ?: state.cacheSavedAt,
                filteredTransactions = filteredFrom(combined, wallets, state.transactionFilters),
                transactionsLoading = false,
                transactionsError = null,
                dashboardTransactions = dashboardTx,
                dashboardAnalytics = FinanceAnalytics.buildDashboardAnalytics(dashboardTx, dashboardMonth.lengthOfMonth()),
                dashboardLoading = false,
                dashboardError = null,
                budgetLoading = false,
            )
        }
    }

    // ---- Dashboard ----

    fun setDashboardMonth(month: YearMonth) {
        if (month.isAfter(currentYearMonth())) return
        val session = _state.value.session ?: return
        val token = session.token
        if (!networkMonitor.isOnline) {
            _state.update { it.copy(dashboardMonth = month) }
            deriveOfflineDashboard(month)
            return
        }
        viewModelScope.launch {
            _state.update { it.copy(dashboardMonth = month, dashboardLoading = true, dashboardError = null) }
            try {
                loadDashboardData(token, month)
            } catch (e: IOException) {
                deriveOfflineDashboard(month)
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải báo cáo tháng.") { msg ->
                    _state.update { it.copy(dashboardLoading = false, dashboardError = msg) }
                }
            }
        }
    }

    fun refreshDashboard() {
        val session = _state.value.session ?: return
        val token = session.token
        if (!networkMonitor.isOnline) {
            deriveOfflineDashboard(_state.value.dashboardMonth)
            return
        }
        viewModelScope.launch {
            _state.update { it.copy(dashboardLoading = true, dashboardError = null) }
            try {
                loadCoreData(session)
                loadDashboardData(token, _state.value.dashboardMonth)
            } catch (e: IOException) {
                hydrateOfflineState()
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải lại tổng quan.") { msg ->
                    _state.update { it.copy(dashboardLoading = false, dashboardError = msg) }
                }
            }
        }
    }

    private fun deriveOfflineDashboard(month: YearMonth) {
        _state.update { state ->
            val txs = transactionsForMonth(state.allTransactions, month)
            state.copy(
                dashboardTransactions = txs,
                dashboardAnalytics = FinanceAnalytics.buildDashboardAnalytics(txs, month.lengthOfMonth()),
                dashboardLoading = false,
                dashboardError = null,
            )
        }
    }

    private suspend fun loadDashboardData(token: String, month: YearMonth) {
        if (!networkMonitor.isOnline) {
            deriveOfflineDashboard(month)
            return
        }
        val monthStr = month.toMonthString()
        val (from, to) = monthDateRange(monthStr)
        try {
            coroutineScope {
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
        } catch (e: IOException) {
            deriveOfflineDashboard(month)
        }
    }

    // ---- Transactions ----

    fun applyTransactionFilters(filters: TransactionFilters) {
        val session = _state.value.session ?: return
        val token = session.token
        _state.update { it.copy(transactionFilters = filters, transactionsLoading = true, transactionsError = null) }
        if (!networkMonitor.isOnline) {
            deriveOfflineFiltered(filters)
            return
        }
        viewModelScope.launch {
            try {
                loadFilteredTransactions(token, filters)
            } catch (e: IOException) {
                deriveOfflineFiltered(filters)
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải danh sách giao dịch.") { msg ->
                    _state.update { it.copy(transactionsLoading = false, transactionsError = msg) }
                }
            }
        }
    }

    fun refreshTransactions() {
        val session = _state.value.session ?: return
        val token = session.token
        if (!networkMonitor.isOnline) {
            hydrateOfflineState()
            return
        }
        viewModelScope.launch {
            _state.update { it.copy(transactionsLoading = true, transactionsError = null) }
            try {
                loadCoreData(session)
                loadFilteredTransactions(token, _state.value.transactionFilters)
            } catch (e: IOException) {
                hydrateOfflineState()
            } catch (e: Exception) {
                handleApiError(e, "Không thể tải lại giao dịch.") { msg ->
                    _state.update { it.copy(transactionsLoading = false, transactionsError = msg) }
                }
            }
        }
    }

    private fun deriveOfflineFiltered(filters: TransactionFilters) {
        _state.update { state ->
            state.copy(
                filteredTransactions = filteredFrom(state.allTransactions, state.wallets, filters),
                transactionsLoading = false,
                transactionsError = null,
            )
        }
    }

    private suspend fun loadFilteredTransactions(token: String, filters: TransactionFilters) {
        if (!networkMonitor.isOnline) {
            deriveOfflineFiltered(filters)
            return
        }
        val report = try {
            ApiClient.getTransactionReport(token, filters)
        } catch (e: IOException) {
            deriveOfflineFiltered(filters)
            return
        }
        val stateSnap = _state.value
        val pendingInFilter = stateSnap.pendingTransactions
            .map { it.toTransaction() }
            .filter { it.matchesFilters(filters) }
        val displayed = sortTransactionsNewestFirst(report.transactions + pendingInFilter)
        val withBalances = FinanceAnalytics.attachBalancesAfterTransactions(
            displayedTransactions = displayed,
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
        if (!networkMonitor.isOnline) return null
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
        val session = _state.value.session ?: return
        val token = session.token

        // Editing a queued offline transaction stays local until it can be synced.
        if (editingId != null && editingId < 0L) {
            if (updatePendingTransaction(editingId, walletId, categoryId, eventId, amount, date, note)) {
                emitToast(ToastEvent.Success("Đã cập nhật giao dịch chờ đồng bộ."))
                onComplete()
            } else {
                emitToast(ToastEvent.Error("Không tìm thấy giao dịch chờ đồng bộ."))
            }
            return
        }

        if (editingId == null && !networkMonitor.isOnline) {
            saveTransactionOffline(session, walletId, categoryId, eventId, amount, date, note)
            onComplete()
            return
        }

        if (editingId != null && !networkMonitor.isOnline) {
            emitToast(ToastEvent.Error("Cần kết nối mạng để sửa giao dịch đã đồng bộ."))
            return
        }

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
            } catch (e: IOException) {
                if (editingId == null) {
                    saveTransactionOffline(session, walletId, categoryId, eventId, amount, date, note)
                    onComplete()
                } else {
                    emitToast(ToastEvent.Error("Không có kết nối mạng. Không thể cập nhật giao dịch đã đồng bộ."))
                }
            } catch (e: Exception) {
                handleApiError(e, "Không thể lưu giao dịch.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    private fun saveTransactionOffline(
        session: UserSession,
        walletId: Long,
        categoryId: Long,
        eventId: Long?,
        amount: Long,
        date: String,
        note: String,
    ) {
        val wallet = _state.value.wallets.firstOrNull { it.id == walletId }
            ?: _state.value.walletSummaries.firstOrNull { it.wallet.id == walletId }?.wallet
        val category = _state.value.categories.firstOrNull { it.id == categoryId }
        if (wallet == null || category == null) {
            emitToast(ToastEvent.Error("Không tìm thấy ví hoặc danh mục để lưu ngoại tuyến."))
            return
        }
        val event = eventId?.let { id -> _state.value.events.firstOrNull { it.id == id } }
        val pending = PendingTransaction(
            localId = UUID.randomUUID().toString(),
            userId = session.id,
            walletId = wallet.id,
            walletName = wallet.name,
            walletIcon = wallet.icon,
            walletType = wallet.walletType,
            categoryId = category.id,
            categoryName = category.name,
            categoryType = category.type,
            categoryIcon = category.icon,
            eventId = eventId,
            eventName = event?.name,
            amount = amount,
            date = date,
            note = note,
            createdAt = System.currentTimeMillis(),
        )
        pendingStore.add(session.id, pending)
        val nextPending = pendingStore.load(session.id)
        _state.update { state -> applyPendingState(state, nextPending) }
        appContext.scheduleOfflineSync()
        emitToast(ToastEvent.Info("Đã lưu giao dịch ngoại tuyến. Giao dịch sẽ được đồng bộ khi có kết nối trở lại."))
    }

    private fun updatePendingTransaction(
        editingId: Long,
        walletId: Long,
        categoryId: Long,
        eventId: Long?,
        amount: Long,
        date: String,
        note: String,
    ): Boolean {
        val session = _state.value.session ?: return false
        val localId = _state.value.pendingTransactions
            .firstOrNull { it.localTransactionId == editingId }
            ?.localId ?: return false
        val existing = pendingStore.load(session.id).firstOrNull { it.localId == localId } ?: return false
        val wallet = _state.value.wallets.firstOrNull { it.id == walletId }
            ?: _state.value.walletSummaries.firstOrNull { it.wallet.id == walletId }?.wallet
        val category = _state.value.categories.firstOrNull { it.id == categoryId }
        val event = eventId?.let { id -> _state.value.events.firstOrNull { it.id == id } }
        val updated = existing.copy(
            walletId = walletId,
            walletName = wallet?.name ?: existing.walletName,
            walletIcon = wallet?.icon ?: existing.walletIcon,
            walletType = wallet?.walletType ?: existing.walletType,
            categoryId = categoryId,
            categoryName = category?.name ?: existing.categoryName,
            categoryType = category?.type ?: existing.categoryType,
            categoryIcon = category?.icon ?: existing.categoryIcon,
            eventId = eventId,
            eventName = event?.name,
            amount = amount,
            date = date,
            note = note,
        )
        pendingStore.update(session.id, updated)
        val nextPending = pendingStore.load(session.id)
        _state.update { state -> applyPendingState(state, nextPending) }
        appContext.scheduleOfflineSync()
        return true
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
        if (!networkMonitor.isOnline) {
            emitToast(ToastEvent.Error("Cần kết nối mạng để chuyển tiền."))
            return
        }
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
        val session = _state.value.session ?: return

        val pendingLocalIds = ids.filter { it < 0L }
        val serverIds = ids.filter { it > 0L }
        if (pendingLocalIds.isNotEmpty()) {
            val targets = _state.value.pendingTransactions
                .filter { it.localTransactionId in pendingLocalIds }
                .map { it.localId }
                .toSet()
            if (targets.isNotEmpty()) {
                val nextPending = pendingStore.removeAll(session.id, targets)
                _state.update { state -> applyPendingState(state, nextPending) }
                appContext.scheduleOfflineSync()
            }
            if (serverIds.isEmpty()) {
                emitToast(ToastEvent.Success("Đã xóa giao dịch chờ đồng bộ."))
                return
            }
        }
        if (serverIds.isEmpty()) return
        if (!networkMonitor.isOnline) {
            emitToast(ToastEvent.Error("Cần kết nối mạng để xóa giao dịch đã đồng bộ."))
            return
        }
        val token = session.token
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                ApiClient.bulkDeleteTransactions(token, serverIds)
                emitToast(ToastEvent.Success("Đã xóa ${serverIds.size} giao dịch."))
                refreshAfterMutation(token)
            } catch (e: Exception) {
                handleApiError(e, "Không thể xóa giao dịch.") { emitToast(ToastEvent.Error(it)) }
            } finally {
                _state.update { it.copy(mutating = false) }
            }
        }
    }

    // ---- Offline sync ----

    private fun handleBackOnline() {
        val session = _state.value.session ?: return
        viewModelScope.launch {
            if (_state.value.pendingTransactions.isNotEmpty()) {
                performPendingSync(showToast = true, refreshAfter = false)
            }
            if (_state.value.session?.id == session.id) {
                refreshAll()
            }
        }
    }

    fun syncPendingTransactions() {
        if (!networkMonitor.isOnline) return
        viewModelScope.launch {
            performPendingSync(showToast = true, refreshAfter = true)
        }
    }

    private suspend fun performPendingSync(showToast: Boolean, refreshAfter: Boolean): Boolean {
        val session = _state.value.session ?: return false
        if (!networkMonitor.isOnline) return false
        if (pendingStore.load(session.id).isEmpty()) return false

        val result = PendingTransactionSyncer.sync(
            token = session.token,
            userId = session.id,
            store = pendingStore,
        )
        _state.update { it.copy(pendingTransactions = result.remaining) }
        appContext.scheduleOfflineSync()

        if (result.authExpired) {
            if (showToast) emitToast(ToastEvent.Error("Phiên đăng nhập đã hết hạn."))
            logout()
            return true
        }
        if (showToast && result.syncedCount > 0) {
            emitToast(ToastEvent.Success("Đã đồng bộ ${result.syncedCount} giao dịch."))
        }
        if (showToast && result.droppedCount > 0) {
            emitToast(ToastEvent.Error("${result.droppedCount} giao dịch không thể đồng bộ."))
        }
        val changed = result.syncedCount > 0 || result.droppedCount > 0
        if (changed) {
            val pendingNow = result.remaining
            _state.update { applyPendingState(it, pendingNow) }
            if (refreshAfter) {
                refreshAfterMutation(session.token)
            }
        }
        return changed
    }

    // ---- Auto-fill from banking notifications ----

    fun setAutoFillEnabled(enabled: Boolean) {
        autoFillStore.setEnabled(enabled)
        if (!enabled) {
            autoFillStore.clearPending()
            _state.update { it.copy(autoFillEnabled = false, pendingAutoFills = emptyList()) }
        } else {
            _state.update { it.copy(autoFillEnabled = true) }
        }
    }

    fun refreshAutoFillState() {
        _state.update {
            it.copy(
                pendingAutoFills = autoFillStore.loadPending(),
                autoFillEnabled = autoFillStore.isEnabled(),
            )
        }
    }

    fun removeAutoFillDraft(id: String) {
        val remaining = autoFillStore.removePending(id)
        _state.update { it.copy(pendingAutoFills = remaining) }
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

    private suspend fun loadBudgetData(token: String, month: YearMonth) {
        if (!networkMonitor.isOnline) {
            _state.update { it.copy(budgetLoading = false, budgetError = "Cần kết nối mạng để tải ngân sách.") }
            return
        }
        coroutineScope {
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
        if (!networkMonitor.isOnline) return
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

    fun createTelegramLink(botToken: String) {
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
                val link = ApiClient.createTelegramLink(token, botToken)
                _state.update { it.copy(telegramLink = link) }
                loadTelegramSettings()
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
                        telegram = it.telegram.copy(connected = false, personal = false, configured = it.telegram.sharedConfigured, botUsername = ""),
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
        val session = _state.value.session ?: return
        val token = session.token
        viewModelScope.launch {
            _state.update { it.copy(mutating = true) }
            try {
                val msg = ApiClient.resetUserData(token)
                val pendingIds = pendingStore.load(session.id).map { it.localId }.toSet()
                if (pendingIds.isNotEmpty()) pendingStore.removeAll(session.id, pendingIds)
                cacheStore.clear(session.id)
                appContext.scheduleOfflineSync()
                _state.update { it.copy(pendingTransactions = emptyList()) }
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
        val session = _state.value.session ?: return
        if (!networkMonitor.isOnline) {
            hydrateOfflineState()
            return
        }
        try {
            loadCoreData(session)
            loadDashboardData(token, _state.value.dashboardMonth)
            loadFilteredTransactions(token, _state.value.transactionFilters)
            runCatching { loadBudgetData(token, _state.value.budgetMonth) }
                .onFailure { if (it is kotlinx.coroutines.CancellationException) throw it }
            _state.value.activeEvent?.id?.let { eventId ->
                runCatching { loadEventDetail(eventId) }
                    .onFailure { if (it is kotlinx.coroutines.CancellationException) throw it }
            }
        } catch (e: IOException) {
            hydrateOfflineState()
        }
    }

    private fun handleApiError(e: Exception, fallback: String, onMessage: (String) -> Unit) {
        if (e is ApiException && e.code == 401) {
            emitToast(ToastEvent.Error("Phiên đăng nhập đã hết hạn."))
            logout()
            return
        }
        if (e is IOException) {
            onMessage("Không có kết nối mạng. Vui lòng kiểm tra lại kết nối.")
            return
        }
        onMessage(e.message?.takeIf { it.isNotBlank() } ?: fallback)
    }

    private fun emitToast(event: ToastEvent) {
        _toasts.tryEmit(event)
    }
}
