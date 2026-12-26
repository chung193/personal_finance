import { useEffect, useState } from "react";
import {
    ChevronDown,
    LayoutDashboard,
    ArrowLeftRight,
    CalendarDays,
    HandCoins,
    Tags,
    Wallet,
    CreditCard,
    PiggyBank,
    ChartNoAxesCombined,
    ReceiptText,
    Settings,
    Menu,
    X,
    Search,
    Bell,
    CircleUserRound,
    PanelLeftClose,
    PanelLeftOpen,
    LogOut,
    Users,
    Banknote,
    Languages,
    Coins,
    Plus,
    Sparkles,
    LayoutGrid,
} from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import { Toaster } from "@/components/ui/toast"
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { getStoredAuthUser } from "@/utils/auth";
import apiService from "@/services/common";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/providers/languageContext";
import { useAppearance } from "@/providers/AppearanceProvider";
import { useGlobalContext } from "@/providers/globalContext";
import TransactionModal from "@/features/transaction/add-modal";

const navigation = [
    {
        titleKey: "overview",
        items: [
            { labelKey: "dashboard", icon: LayoutDashboard, href: "/" },
            { labelKey: "reports", icon: ChartNoAxesCombined, href: "/reports" },
            { labelKey: "billTracking", icon: ReceiptText, href: "/bill-tracking" },
        ],
    },
    {
        titleKey: "finance",
        items: [
            { labelKey: "transactions", icon: ArrowLeftRight, href: "/transactions" },
            { labelKey: "wallets", icon: Wallet, href: "/wallets" },
            { labelKey: "categories", icon: Tags, href: "/categories" },
            { labelKey: "budgets", icon: PiggyBank, href: "/budgets" },
            { labelKey: "subscriptions", icon: CalendarDays, href: "/subscriptions" },
            { labelKey: "families", icon: Users, href: "/families" },
            { labelKey: "events", icon: CalendarDays, href: "/events" },
            { labelKey: "cards", icon: CreditCard, href: "/credit-cards" },
            { labelKey: "loans", icon: HandCoins, href: "/loans" },
            { labelKey: "netWorth", icon: Coins, href: "/net-worth" },
        ],
    },
    {
        titleKey: "admin",
        adminOnly: true,
        items: [{ labelKey: "users", icon: Users, href: "/users", adminOnly: true }],
    },
    {
        titleKey: "utilities",
        items: [
            { labelKey: "salary", icon: Banknote, href: "/salary" },
            { labelKey: "split", icon: HandCoins, href: "/split-expenses" },
        ],
    },
    {
        titleKey: "about",
        items: [
            { labelKey: "whatsNew", icon: Sparkles, href: "/whats-new" },
            { labelKey: "allFeatures", icon: LayoutGrid, href: "/features" },
        ],
    },
];

function matchesPath(path, href) {
    if (href === "/") return path === "/" || path === "/dashboard";
    return path === href || path.startsWith(href + "/");
}

function SidebarNavigation({ groups, path, compact, onNavigate }) {
    const { t } = useLanguage();
    const activeGroup = groups.find(group => group.items.some(item => matchesPath(path, item.href)));
    const [expanded, setExpanded] = useState(activeGroup?.titleKey ?? "overview");

    return (
        <nav className={`min-h-0 flex-1 overflow-y-auto py-3 ${compact ? "space-y-3 px-3" : "space-y-1 px-4"}`}>
            {groups.map(({ titleKey, items }) => {
                const open = expanded === titleKey;
                const id = "sidebar-" + titleKey;
                return (
                    <div key={titleKey}>
                        {!compact && (
                            <button
                                type="button"
                                aria-expanded={open}
                                aria-controls={id}
                                onClick={() => setExpanded(open ? null : titleKey)}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-3 text-left text-sm font-bold tracking-wide hover:bg-sidebar-accent
                                    ${activeGroup?.titleKey === titleKey ? "text-primary" : "text-sidebar-foreground/70"}`}
                            >
                                {t(titleKey)}
                                <ChevronDown aria-hidden="true" size={16}
                                    className={`shrink-0 transition-transform ${open ? "" : "-rotate-90"}`} />
                            </button>
                        )}
                        <div id={id} hidden={!compact && !open} className="space-y-1">
                            {items.map(({ href, icon: Icon, labelKey }) => {
                                const active = matchesPath(path, href);
                                const label = t(labelKey);
                                return (
                                    <Link
                                        key={href}
                                        to={href}
                                        onClick={onNavigate}
                                        aria-current={active ? "page" : undefined}
                                        aria-label={label}
                                        title={compact ? label : undefined}
                                        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors
                                            ${compact ? "justify-center" : ""}
                                            ${active ? "bg-primary/10 text-primary" : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"}`}
                                    >
                                        <Icon size={19} className="shrink-0" />
                                        {!compact && label}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </nav>
    );
}

export default function MainLayout() {
    const { settings } = useAppearance();
    const { openModal } = useGlobalContext();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [desktopCollapsed, setDesktopCollapsed] = useState(false);
    const sidebarCollapsed = desktopCollapsed && !sidebarOpen;
    const [searchTerm, setSearchTerm] = useState("");
    const [notifications, setNotifications] = useState([]);

    const { pathname: currentPath } = useLocation();
    const navigate = useNavigate();
    const authUser = getStoredAuthUser();
    const { language, setLanguage, t } = useLanguage();
    const visibleNavigation = navigation.filter((group) => !group.adminOnly || authUser?.type === "admin");
    const openQuickTransaction = () => {
        openModal("Thêm giao dịch", <TransactionModal onSaved={() => window.dispatchEvent(new Event("finance:transactions-refresh"))} />, { loading: true });
    };

    useEffect(() => {
        let active = true;
        const loadNotifications = async () => {
            try {
                const response = await apiService.get("notifications/summary");
                if (active) setNotifications(response.data.data.notifications ?? []);
            } catch { if (active) setNotifications([]); }
        };
        void loadNotifications();
        window.addEventListener("finance:notifications-refresh", loadNotifications);
        const timer = window.setInterval(loadNotifications, 5 * 60 * 1000);
        return () => { active = false; window.clearInterval(timer); window.removeEventListener("finance:notifications-refresh", loadNotifications); };
    }, []);

    const closeMobileSidebar = () => setSidebarOpen(false);
    const logout = () => {
        localStorage.removeItem("user");
        sessionStorage.removeItem("user");
        navigate("/login", { replace: true });
    };
    const searchExpenses = (event) => {
        event.preventDefault();
        const note = searchTerm.trim();
        if (!note) return;
        navigate(`/transactions?${new URLSearchParams({ type: "expense", note }).toString()}`);
        setSearchTerm("");
        closeMobileSidebar();
    };

    return (
        <div className="min-h-screen bg-background text-foreground">

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/40 lg:hidden"
                    onClick={closeMobileSidebar}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`
                    fixed inset-y-0 left-0 z-50 flex flex-col
                    border-r border-sidebar-border bg-sidebar text-sidebar-foreground
                    transition-all duration-300 ease-in-out
                    ${sidebarCollapsed ? "w-20" : "w-64"}
                    ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
                    lg:translate-x-0
                `}
            >
                {/* Logo */}
                <div className={`flex h-16 items-center border-b border-sidebar-border
                    ${sidebarCollapsed ? "justify-center px-2" : "justify-between px-6"}`}
                >
                    <Link to="/" onClick={closeMobileSidebar} className="flex items-center gap-3">
                        {sidebarCollapsed ? (
                            <img src={settings.favicon || "/only-logo.png"} alt="Finance" className="h-9 w-9 rounded-lg bg-white object-contain p-0.5" />
                        ) : (
                            <img src={settings.logo || "/logo.png"} alt="Finance" className="h-8 w-auto max-w-[150px] rounded bg-white object-contain p-0.5" />
                        )}
                    </Link>

                    <button
                        className="rounded-lg p-1 hover:bg-sidebar-accent lg:hidden"
                        onClick={closeMobileSidebar}
                    >
                        <X size={20} />
                    </button>
                </div>

                <SidebarNavigation
                    key={currentPath}
                    groups={visibleNavigation}
                    path={currentPath}
                    compact={sidebarCollapsed}
                    onNavigate={closeMobileSidebar}
                />

                {/* Sidebar bottom */}
                <div className="border-t border-sidebar-border p-4">
                    <Link
                        to="/settings"
                        onClick={closeMobileSidebar}
                        aria-label={t("settings")}
                        title={sidebarCollapsed ? t("settings") : undefined}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground
                            ${sidebarCollapsed ? "justify-center" : ""}`}
                    >
                        <Settings size={19} className="shrink-0" />

                        {!sidebarCollapsed && t("settings")}
                    </Link>
                </div>
            </aside>

            {/* Main area */}
            <div
                className={`min-h-screen transition-all duration-300 
                    ${sidebarCollapsed ? "lg:pl-20" : "lg:pl-64"}`}
            >
                {/* Header */}
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 text-foreground backdrop-blur-md sm:px-6 lg:px-8">

                    <div className="flex items-center gap-3">

                        {/* Mobile open drawer */}
                        <button
                            className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
                            onClick={() => setSidebarOpen(true)}
                            aria-label={t("openMenu")}
                        >
                            <Menu size={21} />
                        </button>

                        {/* Desktop collapse / expand */}
                        <button
                            className="hidden rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:inline-flex"
                            onClick={() => setDesktopCollapsed((prev) => !prev)}
                            aria-label={sidebarCollapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
                            title={sidebarCollapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
                        >
                            {sidebarCollapsed
                                ? <PanelLeftOpen size={21} />
                                : <PanelLeftClose size={21} />
                            }
                        </button>

                        {/* Search */}
                        <form onSubmit={searchExpenses} className="flex items-center gap-2 rounded-lg bg-muted px-2.5 py-2 text-foreground sm:px-3">
                            <button type="submit" aria-label="Tìm khoản chi theo ghi chú" title="Tìm khoản chi theo ghi chú" className="text-muted-foreground hover:text-foreground"><Search size={17} /></button>
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(event) => setSearchTerm(event.target.value)}
                                placeholder={t("search")}
                                aria-label={t("search")}
                                className="w-32 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground sm:w-48"
                            />
                            <kbd className="hidden rounded border border-border bg-card px-1.5 py-0.5 text-xs text-muted-foreground sm:inline">
                                /
                            </kbd>
                        </form>
                    </div>

                    {/* Header right */}
                    <div className="flex items-center gap-3">
                        <Button type="button" variant="outline" size="sm" onClick={() => setLanguage(language === "vi" ? "en" : "vi")} aria-label={`${t("language")}: ${language === "vi" ? "English" : "Tiếng Việt"}`}>
                            <Languages size={16} /> {language === "vi" ? "EN" : "VI"}
                        </Button>
                        <ModeToggle />
                        <Popover>
                            <PopoverTrigger render={<Button type="button" variant="ghost" size="icon" aria-label="Thông báo" className="relative" />}>
                                <Bell size={20} />
                                {notifications.length > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] text-destructive-foreground">{notifications.length > 9 ? "9+" : notifications.length}</span>}
                            </PopoverTrigger>
                            <PopoverContent align="end" className="w-[min(22rem,calc(100vw-2rem))] rounded-lg p-0">
                                <div className="border-b px-4 py-3 font-semibold">{t("notifications")}</div>
                                {notifications.length === 0 ? <p className="px-4 py-5 text-sm text-muted-foreground">{t("noNotifications")}</p> : <div className="max-h-80 divide-y overflow-y-auto">{notifications.slice(0, 5).map((item) => <Link key={item.id} to={item.type === "budget" ? `/budgets?month=${encodeURIComponent(item.month || "")}` : "/notifications"} className="block px-4 py-3 hover:bg-muted/60"><p className="text-sm font-medium">{item.title}</p><p className="mt-1 text-sm text-muted-foreground">{item.message}</p></Link>)}</div>}
                                <div className="border-t p-2"><Link to="/notifications" className="block rounded-md px-3 py-2 text-center text-sm font-medium text-primary hover:bg-muted">{t("allNotifications")}</Link></div>
                            </PopoverContent>
                        </Popover>

                        <div className="h-8 w-px bg-border" />

                        <Popover>
                            <PopoverTrigger render={<Button type="button" variant="ghost" className="flex max-w-44 items-center gap-2 px-2 sm:max-w-56" aria-label={t("account")} />}>
                                <CircleUserRound size={20} className="shrink-0" />
                                <span className="truncate text-sm font-semibold">{authUser?.name || "Người dùng"}</span>
                            </PopoverTrigger>
                            <PopoverContent align="end" className="w-64 rounded-lg p-0">
                                <div className="space-y-1 border-b px-4 py-3">
                                    <p className="truncate text-sm font-semibold">{authUser?.name || "Người dùng"}</p>
                                    {authUser?.email && <p className="truncate text-sm text-muted-foreground">{authUser.email}</p>}
                                    <p className="text-xs text-muted-foreground">{authUser?.type === "admin" ? t("administrator") : t("user")}</p>
                                </div>
                                <div className="p-1">
                                    <Button type="button" variant="ghost" className="w-full justify-start text-destructive hover:text-destructive" onClick={logout}>
                                        <LogOut size={16} />
                                        {t("logout")}
                                    </Button>
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                </header>

                {/* Page content */}
                <main className="p-4 sm:p-6 lg:p-8">
                    <div className="mx-auto w-full max-w-[1600px]">
                        <Outlet />
                        <Toaster />
                    </div>
                </main>
            </div>
            {settings.quickTransactionButton && <Button type="button" onClick={openQuickTransaction} aria-label={t("quickAddTransaction")} title={t("quickAddTransaction")} className="fixed bottom-5 right-5 z-40 size-14 rounded-full p-0 shadow-lg sm:bottom-8 sm:right-8"><Plus className="size-6" /><span className="sr-only">{t("quickAddTransaction")}</span></Button>}
        </div>
    );
}
