
import { useState } from "react";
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
    ChevronDown,
    CircleUserRound,
    PanelLeftClose,
    PanelLeftOpen,
} from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import { Toaster } from "@/components/ui/toast"
import { Link, Outlet, useLocation } from "react-router-dom";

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
            { label: "Ví của tôi", icon: Wallet, href: "/wallets" },
            { label: "Thẻ tín dụng", icon: CreditCard, href: "/credit-cards" },
            { label: "Vay & cho vay", icon: HandCoins, href: "/loans" },
            { label: "Ngân sách", icon: PiggyBank, href: "/budgets" },
            { label: "Báo cáo", icon: ChartNoAxesCombined, href: "/reports" },
        ],
    },
];

export default function MainLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    const { pathname: currentPath } = useLocation();

    const closeMobileSidebar = () => setSidebarOpen(false);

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
                    {navigation.map((group) => (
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
                        <div className="hidden items-center gap-2 rounded-lg bg-muted px-3 py-2 text-foreground sm:flex">
                            <Search size={17} className="text-muted-foreground" />

                            <input
                                type="text"
                                placeholder="Tìm kiếm..."
                                className="w-48 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                            />

                            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-xs text-muted-foreground">
                                /
                            </kbd>
                        </div>
                    </div>

                    {/* Header right */}
                    <div className="flex items-center gap-3">
                        <ModeToggle />
                        <button className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                            <Bell size={20} />
                            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-background" />
                        </button>

                        <div className="h-8 w-px bg-border" />

                        <button className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-muted">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                                <CircleUserRound size={21} />
                            </div>

                            <div className="hidden text-left sm:block">
                                <p className="text-sm font-semibold text-foreground">User</p>
                                <p className="text-xs text-muted-foreground">Personal Account</p>
                            </div>

                            <ChevronDown size={16} className="hidden text-muted-foreground sm:block" />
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
