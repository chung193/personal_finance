
import { useEffect, useState } from "react";
import {
    LayoutDashboard,
    ArrowLeftRight,
    CalendarDays,
    HandCoins,
    Tags,
    Wallet,
    CreditCard,
    PiggyBank,
    ChartNoAxesCombined,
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
    Banknote
} from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import { Toaster } from "@/components/ui/toast"
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { getStoredAuthUser } from "@/utils/auth";
import apiService from "@/services/common";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

const navigation = [
    {
        title: "TỔNG QUAN",
        items: [
            { label: "Dashboard", icon: LayoutDashboard, href: "/" },
            { label: "Giao dịch", icon: ArrowLeftRight, href: "/transactions" },
        ],
    },
    {
        title: "QUẢN LÝ TÀI CHÍNH",
        items: [
            { label: "Danh mục", icon: Tags, href: "/categories" },
            { label: "Sự kiện", icon: CalendarDays, href: "/events" },
            { label: "Ví", icon: Wallet, href: "/wallets" },
            { label: "Thẻ tín dụng", icon: CreditCard, href: "/credit-cards" },
            { label: "Vay & cho vay", icon: HandCoins, href: "/loans" },
            { label: "Ngân sách", icon: PiggyBank, href: "/budgets" },
        ],
    },
    {
        title: "QUẢN TRỊ",
        items: [{ label: "Người dùng", icon: Users, href: "/users", adminOnly: true }],
    },
    {
        title: "TIỆN ÍCH",
        items: [
            { label: "Tính lương", icon: Banknote, href: "/salary" },
        ],
    },
];

export default function MainLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [notifications, setNotifications] = useState([]);

    const { pathname: currentPath } = useLocation();
    const navigate = useNavigate();
    const authUser = getStoredAuthUser();
    const visibleNavigation = navigation.filter((group) => group.title !== "QUẢN TRỊ" || authUser?.type === "admin");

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
                    <Link to="/" className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Wallet size={20} />
                        </div>

                        {!sidebarCollapsed && (
                            <span className="text-lg font-bold tracking-tight text-sidebar-foreground">
                                Fin<span className="text-primary">ance</span>
                            </span>
                        )}
                    </Link>

                    <button
                        className="rounded-lg p-1 hover:bg-sidebar-accent lg:hidden"
                        onClick={closeMobileSidebar}
                    >
                        <X size={20} />
                    </button>
                </div>



                {/* Navigation */}
                <nav className={`flex-1 space-y-7 overflow-y-auto py-6
                    ${sidebarCollapsed ? "px-3" : "px-4"}`}
                >
                    {visibleNavigation.map((group) => (
                        <div key={group.title}>
                            {!sidebarCollapsed && (
                                <p className="mb-3 px-3 text-xs font-semibold tracking-wider text-sidebar-foreground/60">
                                    {group.title}
                                </p>
                            )}

                            <div className="space-y-1">
                                {group.items.map((item) => {
                                    const Icon = item.icon;
                                    const active = item.href === "/"
                                        ? currentPath === "/" || currentPath === "/dashboard"
                                        : currentPath === item.href || currentPath.startsWith(`${item.href}/`);

                                    return (
                                        <Link
                                            key={item.href}
                                            to={item.href}
                                            onClick={closeMobileSidebar}
                                            title={sidebarCollapsed ? item.label : undefined}
                                            className={`
                                                flex items-center gap-3 rounded-lg px-3 py-2.5
                                                text-sm font-medium transition-colors
                                                ${sidebarCollapsed ? "justify-center" : ""}
                                                ${active
                                                    ? "bg-primary/10 text-primary"
                                                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                                                }
                                            `}
                                        >
                                            <Icon size={19} className="shrink-0" />

                                            {!sidebarCollapsed && item.label}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* Sidebar bottom */}
                <div className="border-t border-sidebar-border p-4">
                    <Link
                        to="/settings"
                        title={sidebarCollapsed ? "Cài đặt" : undefined}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground
                            ${sidebarCollapsed ? "justify-center" : ""}`}
                    >
                        <Settings size={19} className="shrink-0" />

                        {!sidebarCollapsed && "Cài đặt"}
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
                            aria-label="Mở menu"
                        >
                            <Menu size={21} />
                        </button>

                        {/* Desktop collapse / expand */}
                        <button
                            className="hidden rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:inline-flex"
                            onClick={() => setSidebarCollapsed((prev) => !prev)}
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
                                placeholder="Tìm khoản chi theo ghi chú"
                                aria-label="Tìm khoản chi theo ghi chú"
                                className="w-32 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground sm:w-48"
                            />
                            <kbd className="hidden rounded border border-border bg-card px-1.5 py-0.5 text-xs text-muted-foreground sm:inline">
                                /
                            </kbd>
                        </form>
                    </div>

                    {/* Header right */}
                    <div className="flex items-center gap-3">
                        <ModeToggle />
                        <Popover>
                            <PopoverTrigger render={<Button type="button" variant="ghost" size="icon" aria-label="Thông báo" className="relative" />}>
                                <Bell size={20} />
                                {notifications.length > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] text-destructive-foreground">{notifications.length > 9 ? "9+" : notifications.length}</span>}
                            </PopoverTrigger>
                            <PopoverContent align="end" className="w-[min(22rem,calc(100vw-2rem))] rounded-lg p-0">
                                <div className="border-b px-4 py-3 font-semibold">Thông báo</div>
                                {notifications.length === 0 ? <p className="px-4 py-5 text-sm text-muted-foreground">Bạn chưa có thông báo mới.</p> : <div className="max-h-80 divide-y overflow-y-auto">{notifications.map((item) => <div key={item.id} className="px-4 py-3"><p className="text-sm font-medium">{item.title}</p><p className="mt-1 text-sm text-muted-foreground">{item.message}</p></div>)}</div>}
                            </PopoverContent>
                        </Popover>

                        <div className="h-8 w-px bg-border" />

                        <div className="flex items-center gap-2 rounded-lg p-1.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                                <CircleUserRound size={21} />
                            </div>

                            <div className="hidden max-w-40 text-left sm:block sm:max-w-56">
                                <p className="truncate text-sm font-semibold text-foreground">{authUser?.name || "Người dùng"}</p>
                                <p className="truncate text-xs text-muted-foreground">{authUser?.email || ""}{authUser?.type === "admin" ? " · Quản trị viên" : " · User"}</p>
                            </div>
                        </div>
                        <button type="button" onClick={logout} aria-label="Đăng xuất" title="Đăng xuất" className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                            <LogOut size={19} />
                        </button>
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
        </div>
    );
}
