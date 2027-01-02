
import { Toaster } from "@/components/ui/toast"
import { Link, Outlet, useLocation } from "react-router-dom";
import {
    TrendingUp,
    ShieldCheck,
} from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import { useLanguage } from "@/providers/languageContext";
import FinanceLogo from "@/components/FinanceLogo";
import { Button } from "@/components/ui/button";
import { Languages } from "lucide-react";

export default function AuthLayout() {
    const { pathname } = useLocation();
    const { language, setLanguage, t } = useLanguage();
    return (
        <div className="grid h-dvh w-full grid-cols-1 overflow-hidden bg-background text-foreground lg:grid-cols-2">

            {/* LEFT PANEL */}
            <div className="hidden lg:flex relative overflow-hidden bg-[#202B58] text-white p-8 xl:p-12 flex-col justify-between">

                {/* Background decoration */}
                <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-primary/20 blur-3xl" />
                <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-primary/10 blur-3xl" />

                {/* Brand */}
                <div className="relative flex items-center">
                    <FinanceLogo className="w-48" />
                </div>

                {/* Main content */}
                <div className="relative max-w-lg space-y-8">

                    <div className="space-y-4">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-primary-foreground/80">
                            <ShieldCheck size={16} />
                            Smart Personal Finance
                        </div>

                        <h1 className="text-4xl xl:text-5xl font-bold leading-tight tracking-tight">
                            Take control of
                            <span className="block text-primary">
                                your money.
                            </span>
                        </h1>

                        <p className="max-w-md text-base leading-relaxed text-white/75">
                            {t("tagline")}
                        </p>
                    </div>

                    {/* Dashboard preview */}
                    <div className="rounded-2xl border border-white/10 bg-white/10 backdrop-blur-md p-4 shadow-2xl">

                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <p className="text-sm text-white/70">
                                    Total Balance
                                </p>

                                <h2 className="money-income mt-1 text-3xl">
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
                            <span className="text-white/70">
                                compared to last month
                            </span>
                        </div>

                        <div className="flex items-end gap-2 h-24">
                            {[30, 45, 35, 60, 48, 75, 55, 85, 65, 95, 75, 100].map(
                                (height, index) => (
                                    <div
                                        key={index}
                                        className="flex-1 rounded-t-md bg-primary/70 hover:bg-primary transition-colors"
                                        style={{ height: `${height}%` }}
                                    />
                                )
                            )}
                        </div>
                    </div>
                </div>

                <div className="relative flex justify-between text-sm text-white/55">
                    <span>© 2027 Persona Finance</span>
                    <span>Personal Finance Management</span>
                </div>
            </div>
            {/* RIGHT PANEL */}
            <div className="relative flex items-center justify-center overflow-y-auto bg-background px-6 py-6 text-foreground sm:px-10 lg:px-12">
                <div className="absolute right-4 top-4 flex items-center gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setLanguage(language === "vi" ? "en" : "vi")} aria-label={t("language")}><Languages />{language === "vi" ? "EN" : "VI"}</Button>
                    <ModeToggle />
                </div>

                <div className="w-full max-w-sm">

                    {/* Mobile brand */}
                    <div className="mb-12 flex items-center lg:hidden">
                        <FinanceLogo className="w-44" />
                    </div>

                    <div className="mb-9 space-y-2">
                        <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground xl:text-4xl">
                            {t("welcome")}
                        </h1>

                        <p className="text-muted-foreground">
                            {t("loginHint")}
                        </p>
                    </div>
                    <Outlet />
                    <Toaster />
                    {/* Footer */}
                    {pathname === "/login" && <div className="mt-10 text-center"><p className="text-sm text-muted-foreground">{t("registerPrompt")} <Link to="/register" className="font-semibold text-primary hover:underline">{t("register")}</Link></p></div>}
                    {pathname === "/register" && <div className="mt-10 text-center"><p className="text-sm text-muted-foreground">{t("loginPrompt")} <Link to="/login" className="font-semibold text-primary hover:underline">{t("login")}</Link></p></div>}

                    <div className="mt-12 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                        <ShieldCheck size={15} />
                        {t("secure")}
                    </div>
                    <div className="mt-4 flex items-center justify-center gap-3 text-xs text-muted-foreground">
                        <Link to="/proxy" className="hover:text-foreground hover:underline">Chính sách bảo mật</Link>
                        <span aria-hidden="true">·</span>
                        <Link to="/terms" className="hover:text-foreground hover:underline">Điều khoản sử dụng</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
