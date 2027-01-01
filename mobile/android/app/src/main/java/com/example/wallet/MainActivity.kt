package com.example.wallet

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.GridView
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.wallet.data.model.AppLanguage
import com.example.wallet.data.model.AutoFillDraft
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.NotificationItem
import com.example.wallet.ui.ToastEvent
import com.example.wallet.ui.i18n.AppStrings
import com.example.wallet.ui.i18n.LocalAppLanguage
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import com.example.wallet.data.remote.ApiClient
import com.example.wallet.data.model.Wallet
import com.example.wallet.ui.WalletViewModel
import com.example.wallet.ui.screens.about.AllFeaturesScreen
import com.example.wallet.ui.screens.about.DonateScreen
import com.example.wallet.ui.screens.about.WelcomeTour
import com.example.wallet.ui.screens.about.WhatsNewScreen
import com.example.wallet.ui.screens.auth.AuthFlowScreen
import com.example.wallet.ui.screens.budgets.BudgetsScreen
import com.example.wallet.ui.screens.categories.CategoriesScreen
import com.example.wallet.ui.screens.dashboard.DashboardScreen
import com.example.wallet.ui.screens.events.EventDetailScreen
import com.example.wallet.ui.screens.events.EventsScreen
import com.example.wallet.ui.screens.loans.LoansScreen
import com.example.wallet.ui.screens.more.MoreHubScreen
import com.example.wallet.ui.screens.more.SecondaryRoute
import com.example.wallet.ui.screens.notifications.NotificationsScreen
import com.example.wallet.ui.screens.assets.NetWorthScreen
import com.example.wallet.ui.screens.settings.AdminUsersScreen
import com.example.wallet.ui.screens.settings.SettingsScreen
import com.example.wallet.ui.screens.transactions.TransactionFormSheet
import com.example.wallet.ui.screens.transactions.TransactionsScreen
import com.example.wallet.ui.screens.transactions.TransferFormSheet
import com.example.wallet.ui.screens.utilities.SalaryScreen
import com.example.wallet.ui.screens.utilities.SplitExpensesScreen
import com.example.wallet.ui.screens.wallets.WalletsScreen
import com.example.wallet.ui.theme.WalletTheme
import com.example.wallet.ui.theme.WalletThemeTokens
import java.util.concurrent.atomic.AtomicInteger

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            WalletAppRoot()
        }
    }
}

private enum class MainTab(
    val label: String,
    val icon: ImageVector,
) {
    OVERVIEW("Tổng quan", Icons.Rounded.Home),
    TRANSACTIONS("Giao dịch", Icons.AutoMirrored.Rounded.ReceiptLong),
    ADD_TRANSACTION("Thêm", Icons.Rounded.Add),
    WALLETS("Ví & Thẻ", Icons.Rounded.AccountBalanceWallet),
    MORE("Mở rộng", Icons.Rounded.GridView),
}

private sealed interface AppOverlay {
    data class Sub(val route: SecondaryRoute) : AppOverlay
    data class EventDetail(val eventId: Long) : AppOverlay
}

@Composable
private fun WalletAppRoot(
    viewModel: WalletViewModel = viewModel(),
) {
    val state by viewModel.state.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }
    val context = LocalContext.current
    var lastToast by remember { mutableStateOf<ToastEvent?>(null) }
    var pendingSystemNotification by remember { mutableStateOf<ToastEvent?>(null) }
    var notificationPermissionRequested by rememberSaveable { mutableStateOf(false) }
    var notificationsAllowed by remember {
        mutableStateOf(Build.VERSION.SDK_INT < 33 ||
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
    }
    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission(),
    ) { granted ->
        val pending = pendingSystemNotification
        pendingSystemNotification = null
        notificationsAllowed = granted
        if (granted) context.paymentSync()
        if (granted && pending != null) {
            showSystemNotification(context, pending, viewModel.state.value.language)
        }
    }

    LaunchedEffect(state.session?.id) {
        if (state.session != null && Build.VERSION.SDK_INT >= 33 &&
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED &&
            !notificationPermissionRequested) {
            notificationPermissionRequested = true
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        context.paymentSync()
    }

    LaunchedEffect(state.session?.id, state.notifications, notificationsAllowed) {
        val userId = state.session?.id ?: return@LaunchedEffect
        if (!notificationsAllowed) return@LaunchedEffect
        val preferences = context.getSharedPreferences("budget_alerts", Context.MODE_PRIVATE)
        state.notifications.filter { it.type == "budget" }.forEach { item ->
            val key = "${userId}_${item.readKey}"
            if (!preferences.getBoolean(key, false)) {
                showBudgetAlertNotification(context, item, viewModel.state.value.language)
                preferences.edit().putBoolean(key, true).apply()
            }
        }
    }

    LaunchedEffect(viewModel) {
        viewModel.toasts.collect { toast ->
            val needsRuntimePermission = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            if (needsRuntimePermission) {
                pendingSystemNotification = toast
                if (!notificationPermissionRequested) {
                    notificationPermissionRequested = true
                    notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                }
            } else {
                showSystemNotification(context, toast, viewModel.state.value.language)
            }

            lastToast = toast
            snackbarHostState.currentSnackbarData?.dismiss()
            snackbarHostState.showSnackbar(
                message = AppStrings.translate(toast.message, viewModel.state.value.language),
                duration = SnackbarDuration.Short,
            )
        }
    }

    CompositionLocalProvider(LocalAppLanguage provides state.language) {
    WalletTheme(
        themePreference = state.themePreference,
        appearance = state.appearance,
    ) {
        AppUpdatePrompt()
        val semantic = WalletThemeTokens.colors

        val currentSession = state.session
        if (currentSession == null) {
            Scaffold(
                containerColor = MaterialTheme.colorScheme.background,
                topBar = {
                    if (!state.isOnline) OfflineStatusBanner(pendingCount = state.pendingSyncCount)
                },
                snackbarHost = {
                    WalletSnackbarHost(hostState = snackbarHostState, lastToast = lastToast)
                },
            ) { innerPadding ->
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding),
                ) {
                    AuthFlowScreen(
                        state = state,
                        onLogin = viewModel::login,
                        onGoogleLogin = viewModel::googleLogin,
                        onRegister = viewModel::register,
                        onForgotPassword = viewModel::forgotPassword,
                        onClearFeedback = viewModel::clearAuthFeedback,
                        onLanguageChange = viewModel::setLanguage,
                    )
                }
            }
        } else {
            var activeTab by remember { mutableStateOf(MainTab.OVERVIEW) }
            var showGuide by androidx.compose.runtime.saveable.rememberSaveable(currentSession.id) {
                mutableStateOf(currentSession.showTour)
            }
            if (showGuide) WelcomeTour(state) { showGuide = false }
            var overlayStack by remember { mutableStateOf<List<AppOverlay>>(emptyList()) }

            var showTransactionSheet by remember { mutableStateOf(false) }
            var editingTransaction by remember { mutableStateOf<Transaction?>(null) }
            var presetEventId by remember { mutableStateOf<Long?>(null) }
            var activeAutoFill by remember { mutableStateOf<AutoFillDraft?>(null) }

            var showTransferSheet by remember { mutableStateOf(false) }
            var editingTransfer by remember { mutableStateOf<Transaction?>(null) }

            val pushOverlay: (AppOverlay) -> Unit = { target ->
                if (overlayStack.lastOrNull() != target) {
                    overlayStack = overlayStack + target
                }
            }
            LaunchedEffect(Unit) {
                val intent = (context as? MainActivity)?.intent
                if (intent?.getBooleanExtra("payments", false) == true) {
                    intent.removeExtra("payments")
                    pushOverlay(AppOverlay.Sub(SecondaryRoute.PAYMENTS))
                }
                val budgetMonth = intent?.getStringExtra("open_budget_month")
                if (!budgetMonth.isNullOrBlank()) {
                    intent.removeExtra("open_budget_month")
                    runCatching { java.time.YearMonth.parse(budgetMonth) }.getOrNull()?.let { month ->
                        viewModel.setBudgetMonth(month)
                        pushOverlay(AppOverlay.Sub(SecondaryRoute.BUDGETS))
                    }
                }
            }
            val popOverlay: () -> Unit = {
                if (overlayStack.isNotEmpty()) {
                    overlayStack = overlayStack.dropLast(1)
                }
            }
            val openTransactionCreator: (Long?) -> Unit = { eventId ->
                activeAutoFill = null
                editingTransaction = null
                presetEventId = eventId
                showTransactionSheet = true
            }
            val openTransferCreator: () -> Unit = {
                editingTransfer = null
                showTransferSheet = true
            }
            val openTransactionOrTransferEditor: (Transaction) -> Unit = { tx ->
                if (tx.isTransfer) {
                    editingTransfer = tx
                    showTransferSheet = true
                } else {
                    activeAutoFill = null
                    editingTransaction = tx
                    presetEventId = null
                    showTransactionSheet = true
                }
            }

            LaunchedEffect(
                state.session?.id,
                state.autoFillEnabled,
                state.pendingAutoFills,
                activeAutoFill,
                showTransactionSheet,
                showTransferSheet,
            ) {
                if (state.session == null || !state.autoFillEnabled) return@LaunchedEffect
                if (!showTransactionSheet && !showTransferSheet && activeAutoFill == null) {
                    val next = state.pendingAutoFills.firstOrNull()
                    if (next != null) {
                        activeAutoFill = next
                        editingTransaction = null
                        presetEventId = null
                        showTransactionSheet = true
                    }
                }
            }

            BackHandler(enabled = overlayStack.isNotEmpty()) {
                popOverlay()
            }

            val currentOverlay = overlayStack.lastOrNull()

            Scaffold(
                containerColor = MaterialTheme.colorScheme.background,
                topBar = {
                    if (!state.isOnline) OfflineStatusBanner(pendingCount = state.pendingSyncCount)
                },
                snackbarHost = {
                    WalletSnackbarHost(hostState = snackbarHostState, lastToast = lastToast)
                },
                floatingActionButton = {
                    if (state.appearance.quickTransactionButton) {
                        FloatingActionButton(
                            onClick = { openTransactionCreator(null) },
                            containerColor = MaterialTheme.colorScheme.primary,
                            contentColor = MaterialTheme.colorScheme.onPrimary,
                        ) {
                            Icon(Icons.Rounded.Add, contentDescription = tr("Thêm giao dịch nhanh"))
                        }
                    }
                },
                bottomBar = {
                    Surface(color = MaterialTheme.colorScheme.surface) {
                        Box {
                            HorizontalDivider(color = semantic.border)
                            NavigationBar(
                                containerColor = MaterialTheme.colorScheme.surface,
                                tonalElevation = 0.dp,
                            ) {
                                MainTab.entries.forEach { tab ->
                                    val selected = activeTab == tab
                                    NavigationBarItem(
                                        selected = selected,
                                        onClick = {
                                            if (tab == MainTab.ADD_TRANSACTION) {
                                                openTransactionCreator(null)
                                            } else {
                                                overlayStack = emptyList()
                                                activeTab = tab
                                            }
                                        },
                                        icon = {
                                            Icon(
                                                tab.icon,
                                                contentDescription = tr(tab.label),
                                            )
                                        },
                                        label = {
                                            Text(
                                                tab.label,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                            )
                                        },
                                        colors = NavigationBarItemDefaults.colors(
                                            selectedIconColor = MaterialTheme.colorScheme.primary,
                                            selectedTextColor = MaterialTheme.colorScheme.primary,
                                            indicatorColor = semantic.primarySoft,
                                            unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                            unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                        ),
                                    )
                                }
                            }
                        }
                    }
                },
            ) { innerPadding ->
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding),
                ) {
                    val contentKey: Any = currentOverlay ?: activeTab
                    AnimatedContent(
                        targetState = contentKey,
                        transitionSpec = {
                            fadeIn(tween(180)) togetherWith fadeOut(tween(150))
                        },
                        label = "mainContent",
                    ) { destination ->
                        when (destination) {
                            MainTab.ADD_TRANSACTION -> Unit

                            MainTab.OVERVIEW -> DashboardScreen(
                                state = state,
                                onMonthChange = viewModel::setDashboardMonth,
                                onRefresh = viewModel::refreshDashboard,
                                onQuickAddTransaction = { openTransactionCreator(null) },
                                onQuickTransfer = openTransferCreator,
                                onNavigateToBudgets = { pushOverlay(AppOverlay.Sub(SecondaryRoute.BUDGETS)) },
                                onNavigateToWallets = { activeTab = MainTab.WALLETS },
                                onNavigateToNotifications = { pushOverlay(AppOverlay.Sub(SecondaryRoute.NOTIFICATIONS)) },
                            )

                            MainTab.TRANSACTIONS -> TransactionsScreen(
                                state = state,
                                onApplyFilters = viewModel::applyTransactionFilters,
                                onRefresh = viewModel::refreshTransactions,
                                onAddTransaction = { openTransactionCreator(null) },
                                onAddTransfer = openTransferCreator,
                                onEditTransaction = openTransactionOrTransferEditor,
                                onDeleteTransactions = viewModel::deleteTransactions,
                            )

                            MainTab.WALLETS -> WalletsScreen(
                                state = state,
                                onCreditCardMonthChange = viewModel::setCreditCardMonth,
                                onSaveWallet = viewModel::saveWallet,
                                onDeleteWallet = { walletId -> viewModel.deleteWallets(listOf(walletId)) },
                            )

                            MainTab.MORE -> MoreHubScreen(
                                state = state,
                                onOpenRoute = { route -> pushOverlay(AppOverlay.Sub(route)) },
                            )

                            is AppOverlay.Sub -> when (destination.route) {
                                SecondaryRoute.NET_WORTH -> NetWorthScreen(
                                    userId = state.session?.id ?: 0L,
                                    walletBalance = state.totalBalance,
                                    onBack = popOverlay,
                                )
                                SecondaryRoute.NOTIFICATIONS -> NotificationsScreen(
                                    state = state,
                                    onBack = popOverlay,
                                    onOpened = viewModel::markNotificationsAsRead,
                                    onNotificationClick = { item ->
                                        if (item.type == "budget") {
                                            val month = item.month?.let { runCatching { java.time.YearMonth.parse(it) }.getOrNull() }
                                                ?: java.time.YearMonth.now()
                                            viewModel.markNotificationsAsRead()
                                            viewModel.setBudgetMonth(month)
                                            pushOverlay(AppOverlay.Sub(SecondaryRoute.BUDGETS))
                                        }
                                    },
                                )
                                SecondaryRoute.FAMILY, SecondaryRoute.REPORTS, SecondaryRoute.PAYMENTS ->
                                    com.example.wallet.ui.screens.planning.PlanningScreen(destination.route, state, popOverlay, viewModel::refreshAll)
                                SecondaryRoute.BUDGETS -> BudgetsScreen(
                                    state = state,
                                    onBack = popOverlay,
                                    onMonthChange = viewModel::setBudgetMonth,
                                    onRefresh = viewModel::refreshBudgets,
                                    onAddDraft = viewModel::addBudgetDraft,
                                    onUpdateDraftAmount = viewModel::updateBudgetDraftAmount,
                                    onRemoveDraft = viewModel::removeBudgetDraft,
                                    onSaveBudgets = viewModel::saveBudgets,
                                    onCopyPrevious = viewModel::copyPreviousBudget,
                                    onClearMonth = viewModel::clearMonthBudgets,
                                )

                                SecondaryRoute.CATEGORIES -> CategoriesScreen(
                                    state = state,
                                    onBack = popOverlay,
                                    onSaveCategory = viewModel::saveCategory,
                                    onDeleteCategories = viewModel::deleteCategories,
                                )

                                SecondaryRoute.EVENTS -> EventsScreen(
                                    state = state,
                                    onBack = popOverlay,
                                    onOpenEvent = { id -> pushOverlay(AppOverlay.EventDetail(id)) },
                                    onSaveEvent = viewModel::saveEvent,
                                    onDeleteEvent = viewModel::deleteEvent,
                                )

                                SecondaryRoute.LOANS -> LoansScreen(
                                    state = state,
                                    onBack = popOverlay,
                                    onRefresh = viewModel::refreshTransactions,
                                    onCompleteLoan = viewModel::completeLoan,
                                )

                                SecondaryRoute.SPLIT_EXPENSES -> SplitExpensesScreen(
                                    state = state,
                                    onBack = popOverlay,
                                    onCreateGroup = viewModel::createSplitEvent,
                                    onDeleteGroup = viewModel::deleteSplitEvent,
                                    onAddMember = viewModel::addSplitMember,
                                    onRemoveMember = viewModel::removeSplitMember,
                                    onAddExpense = viewModel::addSplitExpense,
                                    onRemoveExpense = viewModel::removeSplitExpense,
                                )

                                SecondaryRoute.BILL_TRACKING ->
                                    com.example.wallet.ui.screens.planning.BillTrackingScreen(
                                        state = state,
                                        onBack = popOverlay,
                                    )

                                SecondaryRoute.SALARY -> SalaryScreen(
                                    state = state,
                                    onBack = popOverlay,
                                    onUpdateInput = viewModel::updateSalaryInput,
                                    onReset = viewModel::resetSalaryInput,
                                )

                                SecondaryRoute.DONATE -> DonateScreen(popOverlay)
                                SecondaryRoute.TOUR -> WelcomeTour(state, popOverlay)
                                SecondaryRoute.WHATS_NEW -> WhatsNewScreen(
                                    onBack = popOverlay,
                                    onOpenAllFeatures = { pushOverlay(AppOverlay.Sub(SecondaryRoute.ALL_FEATURES)) },
                                )

                                SecondaryRoute.ALL_FEATURES -> AllFeaturesScreen(
                                    onBack = popOverlay,
                                    onOpenWhatsNew = { pushOverlay(AppOverlay.Sub(SecondaryRoute.WHATS_NEW)) },
                                )

                                SecondaryRoute.ADMIN_USERS -> AdminUsersScreen(
                                    state = state,
                                    onBack = popOverlay,
                                    onLoadUsers = viewModel::loadAdminUsers,
                                    onSaveUser = viewModel::saveAdminUser,
                                    onDeleteUser = viewModel::deleteAdminUser,
                                )

                                SecondaryRoute.SETTINGS -> SettingsScreen(
                                    state = state,
                                    onBack = popOverlay,
                                    onLanguageChange = viewModel::setLanguage,
                                    onThemeChange = viewModel::setThemePreference,
                                    onUpdateAppearance = viewModel::updateAppearance,
                                    onResetAppearance = viewModel::resetAppearance,
                                    onLoadTelegram = viewModel::loadTelegramSettings,
                                    onPollTelegram = viewModel::pollTelegramSettings,
                                    onUpdateTelegram = viewModel::updateTelegram,
                                    onSaveTelegram = viewModel::saveTelegramSettings,
                                    onCreateTelegramLink = viewModel::createTelegramLink,
                                    onDisconnectTelegram = viewModel::disconnectTelegram,
                                    onClearTelegramMessage = viewModel::clearTelegramMessage,
                                    onSetAutoFillEnabled = viewModel::setAutoFillEnabled,
                                    onOpenAdminUsers = { pushOverlay(AppOverlay.Sub(SecondaryRoute.ADMIN_USERS)) },
                                    onResetData = { viewModel.resetAllFinancialData {} },
                                    onLogout = viewModel::logout,
                                )
                            }

                            is AppOverlay.EventDetail -> EventDetailScreen(
                                eventId = destination.eventId,
                                state = state,
                                onBack = popOverlay,
                                onLoadEvent = viewModel::loadEventDetail,
                                onAddEventTransaction = { evId -> openTransactionCreator(evId) },
                                onEditTransaction = openTransactionOrTransferEditor,
                                onDeleteTransaction = { txId -> viewModel.deleteTransactions(listOf(txId)) },
                                onSaveEvent = viewModel::saveEvent,
                            )
                        }
                    }
                }
            }

            if (showTransactionSheet) {
                var shared by remember { mutableStateOf(emptyList<Wallet>()) }
                LaunchedEffect(state.session?.token, state.isOnline) {
                    if (!state.isOnline) {
                        shared = emptyList()
                        return@LaunchedEffect
                    }
                    try {
                        shared = ApiClient.familyWallets(requireNotNull(state.session).token)
                    } catch (e: kotlinx.coroutines.CancellationException) {
                        throw e
                    } catch (_: Exception) {
                        shared = emptyList()
                        snackbarHostState.showSnackbar(
                            AppStrings.translate("Không tải được ví chung. Thử mở lại mẫu giao dịch.", viewModel.state.value.language)
                        )
                    }
                }
                TransactionFormSheet(
                    editing = editingTransaction,
                    presetEventId = presetEventId,
                    autoFill = activeAutoFill,
                    wallets = state.wallets + shared,
                    categoryTree = state.categoryTree,
                    events = state.events,
                    mutating = state.mutating,
                    onQuickCategory = { name ->
                        val category = com.example.wallet.data.remote.ApiClient.createCategory(
                            requireNotNull(state.session).token, name, "expense", "", null)
                        viewModel.refreshAll()
                        category.id
                    },
                    onCheckBudgetOverrun = viewModel::checkBudgetOverrun,
                    onSave = { editingId, walletId, categoryId, eventId, amount, date, note, onComplete ->
                        viewModel.saveTransaction(
                            editingId = editingId,
                            walletId = walletId,
                            categoryId = categoryId,
                            eventId = eventId,
                            amount = amount,
                            date = date,
                            note = note,
                            onComplete = {
                                activeAutoFill?.let { draft -> viewModel.removeAutoFillDraft(draft.id) }
                                activeAutoFill = null
                                onComplete()
                            },
                        )
                    },
                    onDismiss = {
                        activeAutoFill?.let { draft -> viewModel.removeAutoFillDraft(draft.id) }
                        activeAutoFill = null
                        showTransactionSheet = false
                        editingTransaction = null
                        presetEventId = null
                    },
                )
            }

            if (showTransferSheet) {
                TransferFormSheet(
                    editing = editingTransfer,
                    wallets = state.wallets,
                    mutating = state.mutating,
                    onSave = { editingId, fromWalletId, toWalletId, amount, date, note ->
                        viewModel.saveTransfer(
                            editingId = editingId,
                            fromWalletId = fromWalletId,
                            toWalletId = toWalletId,
                            amount = amount,
                            date = date,
                            note = note,
                        ) {
                            showTransferSheet = false
                            editingTransfer = null
                        }
                    },
                    onDismiss = {
                        showTransferSheet = false
                        editingTransfer = null
                    },
                )
            }
        }
    }
    }
}

@Composable
private fun OfflineStatusBanner(pendingCount: Int) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        color = Color(0xFFC62828),
        contentColor = Color.White,
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 16.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Icon(
                imageVector = Icons.Rounded.CloudOff,
                contentDescription = null,
                tint = Color.White,
                modifier = Modifier.size(18.dp),
            )
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Không có kết nối mạng",
                    style = MaterialTheme.typography.labelLarge,
                    color = Color.White,
                )
                Text(
                    text = if (pendingCount > 0) {
                        "$pendingCount giao dịch đang chờ đồng bộ khi có mạng trở lại."
                    } else {
                        "Giao dịch mới sẽ được lưu và tự đồng bộ khi có mạng trở lại."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = Color.White.copy(alpha = 0.92f),
                )
            }
        }
    }
}

private const val WALLET_NOTIFICATION_CHANNEL_ID = "wallet_messages"
private val walletNotificationIds = AtomicInteger(1)

private fun showSystemNotification(context: Context, event: ToastEvent, language: AppLanguage) {
    val notificationManager = context.getSystemService(NotificationManager::class.java)
    notificationManager.createNotificationChannel(
        NotificationChannel(
            WALLET_NOTIFICATION_CHANNEL_ID,
            AppStrings.translate("Thông báo ứng dụng", language),
            NotificationManager.IMPORTANCE_DEFAULT,
        ).apply {
            description = AppStrings.translate("Thông báo kết quả thao tác trong ứng dụng", language)
        },
    )

    val title = when (event) {
        is ToastEvent.Success -> AppStrings.translate("Thành công", language)
        is ToastEvent.Error -> AppStrings.translate("Có lỗi", language)
        is ToastEvent.Info -> AppStrings.translate("Thông báo", language)
    }
    val message = AppStrings.translate(event.message, language)
    val openAppIntent = PendingIntent.getActivity(
        context,
        0,
        Intent(context, MainActivity::class.java),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val notification = Notification.Builder(context, WALLET_NOTIFICATION_CHANNEL_ID)
        .setSmallIcon(android.R.drawable.ic_dialog_info)
        .setContentTitle(title)
        .setContentText(message)
        .setStyle(Notification.BigTextStyle().bigText(message))
        .setContentIntent(openAppIntent)
        .setAutoCancel(true)
        .build()

    notificationManager.notify(walletNotificationIds.getAndIncrement(), notification)
}

private fun showBudgetAlertNotification(context: Context, item: NotificationItem, language: AppLanguage) {
    val manager = context.getSystemService(NotificationManager::class.java)
    manager.createNotificationChannel(
        NotificationChannel(
            WALLET_NOTIFICATION_CHANNEL_ID,
            AppStrings.translate("Thông báo ứng dụng", language),
            NotificationManager.IMPORTANCE_DEFAULT,
        ),
    )
    val month = item.month ?: java.time.YearMonth.now().toString()
    val openBudgets = Intent(context, MainActivity::class.java)
        .putExtra("open_budget_month", month)
        .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
    val pendingIntent = PendingIntent.getActivity(
        context,
        item.readKey.hashCode(),
        openBudgets,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val title = AppStrings.translate(item.title, language)
    val message = AppStrings.translate(item.message, language)
    val notification = Notification.Builder(context, WALLET_NOTIFICATION_CHANNEL_ID)
        .setSmallIcon(android.R.drawable.ic_dialog_alert)
        .setContentTitle(title)
        .setContentText(message)
        .setStyle(Notification.BigTextStyle().bigText(message))
        .setContentIntent(pendingIntent)
        .setAutoCancel(true)
        .build()
    manager.notify(item.readKey.hashCode(), notification)
}

@Composable
private fun WalletSnackbarHost(
    hostState: SnackbarHostState,
    lastToast: ToastEvent?,
) {
    val semantic = WalletThemeTokens.colors
    SnackbarHost(hostState = hostState) { data ->
        val containerColor = when (lastToast) {
            is ToastEvent.Error -> semantic.expense
            is ToastEvent.Success -> semantic.income
            else -> MaterialTheme.colorScheme.inverseSurface
        }
        val contentColor = when (lastToast) {
            is ToastEvent.Error, is ToastEvent.Success -> androidx.compose.ui.graphics.Color.White
            else -> MaterialTheme.colorScheme.inverseOnSurface
        }
        Snackbar(
            snackbarData = data,
            shape = RoundedCornerShape(14.dp),
            containerColor = containerColor,
            contentColor = contentColor,
        )
    }
}
