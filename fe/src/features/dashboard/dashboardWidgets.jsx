import { Link } from "react-router-dom"
import { formatMoney } from "@/utils/common"
import { bi } from "@/lib/bilingual"
import { typePresentation } from "./dashboardAnalytics"
import { IconForEntry } from "./dashboardBreakdowns"

export function MetricCard({ label, value, icon: Icon, tone, helper }) {
    return (
        <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">{label}</p>
                <span className={`flex size-9 items-center justify-center rounded-lg ${tone}`}>
                    <Icon aria-hidden="true" className="size-5" />
                </span>
            </div>
            <p className="money-value mt-3 text-2xl">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{helper}</p>
        </div>
    )
}

export function WeeklyFlowChart({ weeks }) {
    const maxAmount = Math.max(0, ...weeks.flatMap((week) => [week.income, week.expense]))
    const hasTransactions = maxAmount > 0

    return (
        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-semibold">{bi("Nhịp thu chi theo tuần", "Weekly cash flow")}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        So sánh thu nhập và chi tiêu trong từng tuần của tháng.
                    </p>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    {Object.entries(typePresentation).map(([type, presentation]) => (
                        <span key={type} className="flex items-center gap-1.5">
                            <span className={`size-2.5 rounded-sm ${presentation.className}`} />
                            {presentation.label}
                        </span>
                    ))}
                </div>
            </div>
            {!hasTransactions ? (
                <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                    Chưa có dữ liệu thu chi trong tháng này.
                </p>
            ) : (
                <div className="overflow-x-auto">
                    <div className="grid min-w-[400px] grid-cols-5 gap-2">
                        {weeks.map((week) => (
                            <div key={week.index} className="space-y-2 text-center">
                                <div className="flex h-36 items-end justify-center gap-2 rounded-md bg-muted/30 px-2 py-2">
                                    {["income", "expense"].map((type) => {
                                        const amount = week[type]
                                        const height = amount > 0
                                            ? Math.max(3, (amount / maxAmount) * 100)
                                            : 0

                                        return (
                                            <div
                                                key={type}
                                                role="img"
                                                aria-label={`Tuần ${week.index}, ${typePresentation[type].label.toLowerCase()}: ${formatMoney(amount)} đ`}
                                                title={`${typePresentation[type].label}: ${formatMoney(amount)} đ`}
                                                className={`w-5 rounded-t-sm ${typePresentation[type].className}`}
                                                style={{ height: `${height}%` }}
                                            />
                                        )
                                    })}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Tuần {week.index}
                                    <span className="block">{week.startDay}–{week.endDay}</span>
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </section>
    )
}

function AnalysisTile({ title, value, description, tone = "text-foreground" }) {
    return (
        <div className="rounded-lg bg-muted/40 p-4">
            <p className="text-xs font-medium text-muted-foreground">{title}</p>
            <p className={`mt-2 text-lg font-extrabold tabular-nums ${tone}`}>{value}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
        </div>
    )
}

export function FinancialInsights({
    income,
    expense,
    net,
    averageDailyExpense,
    daysElapsed,
    daysInMonth,
    month,
    currentMonth,
    budget,
    topExpenseCategory,
    topExpenseWallet,
}) {
    const totalBudget = Number(budget?.total_budget ?? 0)
    const projectedExpense = daysElapsed > 0
        ? (expense / daysElapsed) * daysInMonth
        : 0
    const expenseForBudget = month === currentMonth ? projectedExpense : expense
    const budgetDifference = expenseForBudget - totalBudget
    const savingRate = income > 0 ? (net / income) * 100 : null
    const formatPercent = (value) => `${Math.round(value)}%`
    const budgetDescription = totalBudget > 0
        ? month === currentMonth
            ? `Dự kiến chi ${formatMoney(projectedExpense)} đ cuối tháng, ngân sách ${formatMoney(totalBudget)} đ.`
            : `Đã chi ${formatMoney(expense)} đ trên ngân sách ${formatMoney(totalBudget)} đ.`
        : `Chi trung bình ${formatMoney(averageDailyExpense)} đ mỗi ngày đã qua.`

    return (
        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
            <div>
                <h2 className="font-semibold">{bi("Phân tích nhanh", "Quick insights")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    Các tín hiệu giúp đánh giá dòng tiền và thói quen chi tiêu trong tháng.
                </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <AnalysisTile
                    title="Tỷ lệ tiết kiệm"
                    value={savingRate == null
                        ? "Chưa đủ dữ liệu"
                        : savingRate >= 0
                            ? formatPercent(savingRate)
                            : `−${formatPercent(Math.abs(savingRate))}`}
                    description={savingRate == null
                        ? "Chưa có thu nhập để tính tỷ lệ tiết kiệm."
                        : savingRate >= 0
                            ? `Còn lại ${formatMoney(net)} đ sau khi chi tiêu.`
                            : `Chi tiêu vượt thu nhập ${formatMoney(Math.abs(net))} đ.`}
                    tone={net < 0 ? "text-rose-700 dark:text-rose-300" : "text-emerald-700 dark:text-emerald-300"}
                />
                <AnalysisTile
                    title={totalBudget > 0 ? "Tiến độ ngân sách" : "Dự báo chi tiêu"}
                    value={totalBudget > 0
                        ? budgetDifference > 0
                            ? `Có thể vượt ${formatMoney(budgetDifference)} đ`
                            : `Trong hạn mức`
                        : `${formatMoney(projectedExpense)} đ`}
                    description={budgetDescription}
                    tone={budgetDifference > 0 && totalBudget > 0
                        ? "text-rose-700 dark:text-rose-300"
                        : "text-primary"}
                />
                <AnalysisTile
                    title="Danh mục chi nhiều nhất"
                    value={topExpenseCategory
                        ? `${topExpenseCategory.name} · ${formatMoney(topExpenseCategory.amount)} đ`
                        : "Chưa có khoản chi"}
                    description={topExpenseCategory && expense > 0
                        ? `${formatPercent((topExpenseCategory.amount / expense) * 100)} tổng chi tiêu tháng này.`
                        : "Sẽ hiển thị khi có giao dịch chi."}
                    tone="text-rose-700 dark:text-rose-300"
                />
                <AnalysisTile
                    title="Ví chi nhiều nhất"
                    value={topExpenseWallet
                        ? `${topExpenseWallet.name} · ${formatMoney(topExpenseWallet.amount)} đ`
                        : "Chưa có khoản chi"}
                    description={topExpenseWallet && expense > 0
                        ? `${formatPercent((topExpenseWallet.amount / expense) * 100)} tổng chi tiêu tháng này.`
                        : "Sẽ hiển thị khi có giao dịch chi."}
                    tone="text-primary"
                />
            </div>
        </section>
    )
}

export function BudgetOverview({ budget }) {
    const items = budget?.budgets ?? []
    const total = Number(budget?.total_budget ?? 0)
    const spent = Number(budget?.total_spent ?? 0)
    const remaining = total - spent
    const percent = total > 0 ? (spent / total) * 100 : 0

    return (
        <section className="space-y-5 rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-semibold">{bi("Hạn mức chi tiêu", "Spending limits")}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Tiến độ ngân sách theo danh mục trong tháng</p>
                </div>
                <Link
                    to="/budgets"
                    className="text-sm font-medium text-primary hover:underline"
                >
                    {bi("Quản lý ngân sách", "Manage budgets")}
                </Link>
            </div>

            {items.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                    Chưa thiết lập ngân sách cho tháng này.
                </p>
            ) : (
                <>
                    <div className="space-y-2">
                        <div className="flex flex-wrap justify-between gap-2 text-sm">
                            <span>Đã chi <strong className="money-expense">{formatMoney(spent)} đ</strong> / <span className="money-value">{formatMoney(total)} đ</span></span>
                            <span className={remaining < 0 ? "font-semibold text-rose-600" : "text-muted-foreground"}>
                                <span className={remaining < 0 ? "money-expense" : "money-income"}>{remaining < 0 ? "Vượt" : "Còn"} {formatMoney(Math.abs(remaining))} đ</span>
                            </span>
                        </div>
                        <div
                            className="h-2 overflow-hidden rounded-full bg-muted"
                            role="progressbar"
                            aria-label="Tổng tiến độ ngân sách"
                            title={`Đã chi ${formatMoney(spent)} đ / ngân sách ${formatMoney(total)} đ (${percent.toFixed(0)}%)`}
                            aria-valuenow={Math.round(percent)}
                            aria-valuemin={0}
                            aria-valuemax={100}
                        >
                            <div
                                className={`h-full rounded-full ${percent > 100 ? "bg-rose-500" : "bg-primary"}`}
                                style={{ width: `${Math.min(100, percent)}%` }}
                            />
                        </div>
                    </div>
                    <ul className="divide-y divide-border">
                        {items.slice().sort((first, second) => (
                            Number(second.spent) / Math.max(Number(second.amount), 1)
                            - Number(first.spent) / Math.max(Number(first.amount), 1)
                        )).map((item) => {
                            const amount = Number(item.amount || 0)
                            const itemSpent = Number(item.spent || 0)
                            const itemPercent = amount > 0 ? (itemSpent / amount) * 100 : 0
                            const category = item.category ?? {}

                            return (
                                <li key={item.category_id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                                    <div className="flex items-center gap-2">
                                        <IconForEntry entry={{ ...category, name: category.name ?? "Danh mục" }} kind="category" />
                                        <span className="min-w-0 flex-1 truncate text-sm">{category.name ?? "Danh mục"}</span>
                                        <span className={`text-xs font-medium ${itemPercent > 100 ? "text-rose-600" : "text-muted-foreground"}`}>
                                            {itemPercent.toFixed(0)}%
                                        </span>
                                        <span className="text-sm"><span className="money-expense">{formatMoney(itemSpent)}</span> / <span className="money-value">{formatMoney(amount)} đ</span></span>
                                    </div>
                                    <div
                                        className="h-1.5 overflow-hidden rounded-full bg-muted"
                                        role="progressbar"
                                        aria-label={`Ngân sách ${category.name ?? "danh mục"}`}
                                        title={`${category.name ?? "Danh mục"}: ${formatMoney(itemSpent)} / ${formatMoney(amount)} đ (${itemPercent.toFixed(0)}%)`}
                                        aria-valuenow={Math.round(itemPercent)}
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                    >
                                        <div
                                            className={`h-full rounded-full ${itemPercent > 100 ? "bg-rose-500" : "bg-primary"}`}
                                            style={{ width: `${Math.min(100, itemPercent)}%` }}
                                        />
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                </>
            )}
        </section>
    )
}
