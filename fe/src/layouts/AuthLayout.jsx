
import { Toaster } from "@/components/ui/toast"
import { Outlet } from "react-router-dom";
import {
    Wallet,
    TrendingUp,
    ShieldCheck,
} from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";

export default function AuthLayout() {
    return (
        <div className="grid h-dvh w-full grid-cols-1 overflow-hidden bg-background text-foreground lg:grid-cols-2">

            {/* LEFT PANEL */}
            <div className="hidden lg:flex relative overflow-hidden bg-[#202B58] text-white p-8 xl:p-12 flex-col justify-between">

                {/* Background decoration */}
                <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl" />
                <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl" />

                {/* Brand */}
                <div className="relative flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-indigo-500 flex items-center justify-center">
                        <Wallet size={23} />
                    </div>

                    <span className="text-xl font-bold tracking-tight">
                        Finora
                    </span>
                </div>

                {/* Main content */}
                <div className="relative max-w-lg space-y-8">

                    <div className="space-y-4">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-indigo-100">
                            <ShieldCheck size={16} />
                            Smart Personal Finance
                        </div>

                        <h1 className="text-4xl xl:text-5xl font-bold leading-tight tracking-tight">
                            Take control of
                            <span className="block text-indigo-300">
                                your money.
                            </span>
                        </h1>

                        <p className="text-slate-300 text-base leading-relaxed max-w-md">
                            Quản lý thu nhập, chi tiêu và tài sản
                            của bạn trên một nền tảng duy nhất.
                            Đơn giản, trực quan và hiệu quả.
                        </p>
                    </div>

                    {/* Dashboard preview */}
                    <div className="rounded-2xl border border-white/10 bg-white/10 backdrop-blur-md p-4 shadow-2xl">

                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <p className="text-sm text-slate-300">
                                    Total Balance
                                </p>

                                <h2 className="text-3xl font-bold mt-1">
                                    ₫48.250.000
                                </h2>
                            </div>

                            <div className="w-11 h-11 rounded-xl bg-emerald-400/20 flex items-center justify-center text-emerald-300">
                                <TrendingUp size={22} />
                            </div>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-emerald-300 mb-5">
                            <TrendingUp size={16} />
                            <span>12.8%</span>
                            <span className="text-slate-300">
                                compared to last month
                            </span>
                        </div>

                        <div className="flex items-end gap-2 h-24">
                            {[30, 45, 35, 60, 48, 75, 55, 85, 65, 95, 75, 100].map(
                                (height, index) => (
                                    <div
                                        key={index}
                                        className="flex-1 rounded-t-md bg-indigo-300/70 hover:bg-indigo-200 transition-colors"
                                        style={{ height: `${height}%` }}
                                    />
                                )
                            )}
                        </div>
                    </div>
                </div>

                <div className="relative flex justify-between text-sm text-slate-400">
                    <span>© 2026 Finora</span>
                    <span>Personal Finance Management</span>
                </div>
            </div>
            {/* RIGHT PANEL */}
            <div className="relative flex items-center justify-center overflow-y-auto bg-background px-6 py-6 text-foreground sm:px-10 lg:px-12">
                <div className="absolute right-4 top-4">
                    <ModeToggle />
                </div>

                <div className="w-full max-w-sm">

                    {/* Mobile brand */}
                    <div className="flex lg:hidden items-center gap-3 mb-12">
                        <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                            <Wallet size={22} />
                        </div>

                        <span className="text-xl font-bold text-foreground">
                            Finora
                        </span>
                    </div>

                    <div className="mb-9 space-y-2">
                        <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground xl:text-4xl">
                            Welcome back!
                        </h1>

                        <p className="text-muted-foreground">
                            Đăng nhập để tiếp tục quản lý tài chính của bạn.
                        </p>
                    </div>
                    <Outlet />
                    <Toaster />
                    {/* Footer */}
                    <div className="mt-10 text-center">
                        <p className="text-sm text-muted-foreground">
                            Don't have an account?{" "}
                            <a
                                href="/register"
                                className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                            >
                                Create account
                            </a>
                        </p>
                    </div>

                    <div className="mt-12 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                        <ShieldCheck size={15} />
                        Secure personal finance workspace
                    </div>
                </div>
            </div>
        </div>
    );
}
