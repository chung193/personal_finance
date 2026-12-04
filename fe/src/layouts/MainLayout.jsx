
import { useState } from "react";
import {
    LayoutDashboard,
    ArrowLeftRight,
    Tags,
    Wallet,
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
import { Outlet } from "react-router-dom";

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
            { label: "Ví của tôi", icon: Wallet, href: "/wallets" },
            { label: "Ngân sách", icon: PiggyBank, href: "/budgets" },
            { label: "Báo cáo", icon: ChartNoAxesCombined, href: "/reports" },
        ],
    },
];

export default function MainLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    const currentPath = window.location.pathname;

    const closeMobileSidebar = () => setSidebarOpen(false);

    return (
        <div className="min-h-screen text-slate-900">

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 lg:hidden"
                    onClick={closeMobileSidebar}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`
                    fixed inset-y-0 left-0 z-50 flex flex-col
                    border-r border-slate-200 
                    transition-all duration-300 ease-in-out
                    ${sidebarCollapsed ? "w-20" : "w-64"}
                    ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
                    lg:translate-x-0
                `}
            >
                {/* Logo */}
                <div className={`flex h-16 items-center border-b border-slate-100
                    ${sidebarCollapsed ? "justify-center px-2" : "justify-between px-6"}`}
                >
                    <a href="/" className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                            <Wallet size={20} />
                        </div>

                        {!sidebarCollapsed && (
                            <span className="text-lg font-bold tracking-tight">
                                Fin<span className="text-indigo-600">ance</span>
                            </span>
                        )}
                    </a>

                    <button
                        className="rounded-lg p-1 hover:bg-slate-100 lg:hidden"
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
                                <p className="mb-3 px-3 text-xs font-semibold tracking-wider text-slate-400">
                                    {group.title}
                                </p>
                            )}

                            <div className="space-y-1">
                                {group.items.map((item) => {
                                    const Icon = item.icon;
                                    const active = currentPath === item.href;

                                    return (
                                        <a
                                            key={item.href}
                                            href={item.href}
                                            onClick={closeMobileSidebar}
                                            title={sidebarCollapsed ? item.label : undefined}
                                            className={`
                                                flex items-center gap-3 rounded-lg px-3 py-2.5
                                                text-sm font-medium transition-colors
                                                ${sidebarCollapsed ? "justify-center" : ""}
                                                ${active
                                                    ? "bg-indigo-50 text-indigo-700"
                                                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                                }
                                            `}
                                        >
                                            <Icon size={19} className="shrink-0" />

                                            {!sidebarCollapsed && item.label}
                                        </a>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* Sidebar bottom */}
                <div className="border-t border-slate-100 p-4">
                    <a
                        href="/settings"
                        title={sidebarCollapsed ? "Cài đặt" : undefined}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100
                            ${sidebarCollapsed ? "justify-center" : ""}`}
                    >
                        <Settings size={19} className="shrink-0" />

                        {!sidebarCollapsed && "Cài đặt"}
                    </a>
                </div>
            </aside>

            {/* Main area */}
            <div
                className={`min-h-screen transition-all duration-300 
                    ${sidebarCollapsed ? "lg:pl-20" : "lg:pl-64"}`}
            >
                {/* Header */}
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 px-4 backdrop-blur-md sm:px-6 lg:px-8">

                    <div className="flex items-center gap-3">

                        {/* Mobile open drawer */}
                        <button
                            className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Mở menu"
                        >
                            <Menu size={21} />
                        </button>

                        {/* Desktop collapse / expand */}
                        <button
                            className="hidden rounded-lg p-2 hover:bg-slate-100 lg:inline-flex"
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
                        <div className="hidden items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 sm:flex">
                            <Search size={17} className="text-slate-400" />

                            <input
                                type="text"
                                placeholder="Tìm kiếm..."
                                className="w-48 bg-transparent text-sm outline-none placeholder:text-slate-400"
                            />

                            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs text-slate-400">
                                /
                            </kbd>
                        </div>
                    </div>

                    {/* Header right */}
                    <div className="flex items-center gap-3">
                        <ModeToggle />
                        <button className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                            <Bell size={20} />
                            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
                        </button>

                        <div className="h-8 w-px bg-slate-200" />

                        <button className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                                <CircleUserRound size={21} />
                            </div>

                            <div className="hidden text-left sm:block">
                                <p className="text-sm font-semibold">User</p>
                                <p className="text-xs text-slate-500">Personal Account</p>
                            </div>

                            <ChevronDown size={16} className="hidden text-slate-400 sm:block" />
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
