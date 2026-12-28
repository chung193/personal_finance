import { useEffect, useMemo, useState } from "react"
import { Activity, ArrowDownLeft, ArrowUpRight, CalendarDays, PiggyBank, RefreshCw, CircleDollarSign } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import apiService from "@/services/common"
import { formatMoney } from "@/utils/common"
import { getCurrentMonth, getElapsedDays, getMonthRange, getTotalWalletBalance } from "@/features/analytics/financeAnalytics"
import { bi } from "@/lib/bilingual"
import BreakdownPanel from "./dashboardBreakdowns"
import { BudgetOverview, FinancialInsights, MetricCard, WeeklyFlowChart } from "./dashboardWidgets"
import { buildBreakdowns, buildWeeklyFlow } from "./dashboardAnalytics"

export default function DashboardPage() {
    const currentMonth = getCurrentMonth()
    const [month, setMonth] = useState(currentMonth)
    const [transactions, setTransactions] = useState([])
    const [budget, setBudget] = useState(null)
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState(false)
    const [reloadToken, setReloadToken] = useState(0)
    const [walletTotal, setWalletTotal] = useState(null)
    const monthRange = useMemo(() => getMonthRange(month), [month])

    useEffect(() => {
        let active = true
        const loadWalletTotal = async () => {
            try {
                const response = await apiService.get("wallet/balances")
                if (active) setWalletTotal(getTotalWalletBalance(response.data.data ?? []))
            } catch {
                if (active) setWalletTotal(null)
            }
        }
        void loadWalletTotal()
        window.addEventListener("finance:transactions-refresh", loadWalletTotal)
        return () => { active = false; window.removeEventListener("finance:transactions-refresh", loadWalletTotal) }
    }, [])

    useEffect(() => {
        let isActive = true

        Promise.all([
            apiService.get("transaction/report", {
                from_date: monthRange.fromDate,
                to_date: monthRange.toDate,
            }),
            apiService.get("budget", { month }),
        ])
            .then(([transactionResponse, budgetResponse]) => {
                if (!isActive) return
                setTransactions(transactionResponse.data.data.transactions ?? [])
                setBudget(budgetResponse.data.data)
            })
            .catch((error) => {
                if (!isActive) return
                console.error(error)
                setLoadError(true)
            })
            .finally(() => {
                if (isActive) setIsLoading(false)
            })

        return () => {
            isActive = false
        }
    }, [month, monthRange.fromDate, monthRange.toDate, reloadToken])

    const breakdowns = useMemo(() => buildBreakdowns(transactions), [transactions])
    const daysElapsed = getElapsedDays(month)
    const averageDailyExpense = daysElapsed > 0 ? breakdowns.expense / daysElapsed : 0
    const net = breakdowns.income - breakdowns.expense
    const weeklyFlow = useMemo(
        () => buildWeeklyFlow(transactions, monthRange.daysInMonth),
        [transactions, monthRange.daysInMonth],
    )

    const reload = () => {
        setIsLoading(true)
        setLoadError(false)
        setReloadToken((token) => token + 1)
    }

    return (
        <div className="app-page">
            <header className="app-page-header">
                <div>
                    <h1 className="app-page-title">{bi("Tổng quan tài chính", "Financial overview")}</h1>
                    <p className="app-page-description">
                        Theo dõi thu chi, ngân sách và cơ cấu tài chính trong tháng.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <label className="sr-only" htmlFor="dashboard-month">Tháng thống kê</label>
                    <input
                        id="dashboard-month"
                        type="month"
                        lang="vi-VN"
                        max={currentMonth}
                        value={month}
                        onChange={(event) => {
                            if (!event.target.value) return
                            setIsLoading(true)
                            setLoadError(false)
                            setMonth(event.target.value)
                        }}
                        className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    />
                    <Button
                        type="button"
                        variant="outline"
                        className="rounded"
                        disabled={isLoading}
                        aria-label="Tải lại dashboard"
                        onClick={reload}
                    >
                        <RefreshCw aria-hidden="true" />
                    </Button>
                </div>
            </header>

            {loadError ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center">
                    <p className="font-medium">Không thể tải dữ liệu tổng quan</p>
                    <p className="mt-1 text-sm text-muted-foreground">Kiểm tra kết nối rồi thử lại.</p>
                    <Button
                        type="button"
                        variant="outline"
                        className="mt-3 rounded"
                        onClick={reload}
                    >
                        {bi("Thử lại", "Try again")}
                    </Button>
                </div>
            ) : isLoading ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
                    Đang tải báo cáo tháng...
                </div>
            ) : (
                <>
                    <section className="mb-4 rounded-xl border border-primary/20 bg-primary/5 p-5 sm:p-6" aria-label={bi("Tổng số dư ví hiện tại", "Current wallet balance")}>
                        <div className="flex items-center gap-3">
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><CircleDollarSign aria-hidden="true" size={23} /></span>
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-muted-foreground">{bi("Tổng số dư ví hiện tại", "Current total wallet balance")}</p>
                                <p className="mt-1 text-2xl font-extrabold tabular-nums sm:text-3xl">{walletTotal === null ? "—" : `${formatMoney(walletTotal)} đ`}</p>
                            </div>
                            <Link to="/wallets" className="ml-auto shrink-0 text-sm font-medium text-primary hover:underline">{bi("Xem ví", "View wallets")}</Link>
                        </div>
                    </section>
                    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Tổng kết thu chi">
                        <MetricCard
                            label={bi("Tổng thu", "Total income")}
                            value={`${formatMoney(breakdowns.income)} đ`}
                            icon={ArrowDownLeft}
                            tone="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            helper="Tổng thu nhập trong tháng"
                        />
                        <MetricCard
                            label={bi("Tổng chi", "Total expenses")}
                            value={`${formatMoney(breakdowns.expense)} đ`}
                            icon={ArrowUpRight}
                            tone="bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                            helper="Tổng chi tiêu trong tháng"
                        />
                        <MetricCard
                            label={bi("Dòng tiền ròng", "Net cash flow")}
                            value={`${net < 0 ? "-" : ""}${formatMoney(Math.abs(net))} đ`}
                            icon={Activity}
                            tone={net < 0
                                ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                                : "bg-primary/10 text-primary"}
                            helper="Thu nhập trừ chi tiêu"
                        />
                        <MetricCard
                            label={bi("Chi trung bình/ngày", "Average daily spending")}
                            value={`${formatMoney(averageDailyExpense)} đ`}
                            icon={CalendarDays}
                            tone="bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                            helper={`Tính trên ${daysElapsed} ngày đã qua`}
                        />
                    </section>

                    <section className="grid gap-4 xl:grid-cols-2" aria-label="Phân tích tài chính">
                        <WeeklyFlowChart weeks={weeklyFlow} />
                        <FinancialInsights
                            income={breakdowns.income}
                            expense={breakdowns.expense}
                            net={net}
                            averageDailyExpense={averageDailyExpense}
                            daysElapsed={daysElapsed}
                            daysInMonth={monthRange.daysInMonth}
                            month={month}
                            currentMonth={currentMonth}
                            budget={budget}
                            topExpenseCategory={breakdowns.categories.expense[0]}
                            topExpenseWallet={breakdowns.wallets.expense[0]}
                        />
                    </section>

                    <BudgetOverview budget={budget} />

                    <section className="grid gap-4" aria-label="Cơ cấu thu chi">
                        <BreakdownPanel
                            title={bi("Cơ cấu theo danh mục", "Breakdown by category")}
                            kind="category"
                            expense={breakdowns.categories.expense}
                            income={breakdowns.categories.income}
                            expenseTotal={breakdowns.expense}
                            incomeTotal={breakdowns.income}
                        />
                        <BreakdownPanel
                            title={bi("Cơ cấu theo ví", "Breakdown by wallet")}
                            kind="wallet"
                            expense={breakdowns.wallets.expense}
                            income={breakdowns.wallets.income}
                            expenseTotal={breakdowns.expense}
                            incomeTotal={breakdowns.income}
                        />
                    </section>

                    {transactions.length === 0 && (
                        <div className="flex items-center gap-3 rounded-lg border border-dashed border-border px-4 py-4 text-sm text-muted-foreground">
                            <PiggyBank aria-hidden="true" className="size-5" />
                            Chưa có giao dịch trong tháng này.
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
