import { useEffect, useMemo, useState } from "react"
import { Activity, ArrowDownLeft, ArrowUpRight, CalendarDays, PiggyBank, RefreshCw, Wallet, CircleDollarSign } from "lucide-react"
import { DynamicIcon, iconNames } from "lucide-react/dynamic"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import apiService from "@/services/common"
import { formatMoney } from "@/utils/common"
import { getWalletIconUrl } from "@/utils/walletIcons"
import { getCurrentMonth, getElapsedDays, getMonthRange, getTransactionType } from "@/features/analytics/financeAnalytics"
import { bi } from "@/lib/bilingual"

const typePresentation = {
    expense: {
        label: "Chi",
        className: "bg-rose-500",
        textClassName: "text-rose-700 dark:text-rose-300",
    },
    income: {
        label: "Thu",
        className: "bg-emerald-500",
        textClassName: "text-emerald-700 dark:text-emerald-300",
    },
}

function IconForEntry({ entry, kind }) {
    if (kind === "wallet") {
        const iconSrc = getWalletIconUrl(entry.icon)
        return iconSrc
            ? <img src={iconSrc} alt="" className="size-5 shrink-0 object-contain" />
            : <Wallet aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
    }

    return iconNames.includes(entry.icon)
        ? <DynamicIcon name={entry.icon} aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        : <Activity aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
}

function BreakdownList({ kind, label, entries, total, type }) {
    const presentation = typePresentation[type]
    const shownEntries = entries.slice(0, 6)

    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
                <h3 className={`text-sm font-semibold ${presentation.textClassName}`}>{label}</h3>
                <span className={type === "expense" ? "money-expense text-xs" : "money-income text-xs"}>{formatMoney(total)} đ</span>
            </div>
            {shownEntries.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có khoản {presentation.label.toLowerCase()}.</p>
            ) : (
                <ul className="space-y-3">
                    {shownEntries.map((entry) => {
                        const percent = total > 0 ? (entry.amount / total) * 100 : 0
                        return (
                            <li key={entry.id}>
                                <div className="flex items-center gap-2">
                                    <IconForEntry entry={entry} kind={kind} />
                                    <span className="min-w-0 flex-1 truncate text-sm" title={entry.name}>
                                        {entry.name}
                                    </span>
                                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                        {percent.toFixed(0)}%
                                    </span>
                                    <span className={kind === "expense" ? "money-expense shrink-0 text-sm" : "money-income shrink-0 text-sm"}>
                                        {formatMoney(entry.amount)} đ
                                    </span>
                                </div>
                                <div
                                    className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
                                    role="progressbar"
                                    aria-label={`${label} ${entry.name}`}
                                    title={`${entry.name}: ${formatMoney(entry.amount)} đ (${percent.toFixed(0)}%)`}
                                    aria-valuenow={Math.round(percent)}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                >
                                    <div
                                        className={`h-full rounded-full ${presentation.className}`}
                                        style={{ width: `${Math.min(100, percent)}%` }}
                                    />
                                </div>
                            </li>
                        )
                    })}
                    {entries.length > shownEntries.length && (
                        <li className="text-xs text-muted-foreground">
                            Còn {entries.length - shownEntries.length} mục khác
                        </li>
                    )}
                </ul>
            )}
        </section>
    )
}

function PieBreakdownCard({ label, entries, total, type }) {
    const [hoveredSegment, setHoveredSegment] = useState(null)
    const colors = [
        "var(--chart-1)",
        "var(--chart-2)",
        "var(--chart-3)",
        "var(--chart-4)",
        "var(--chart-5)",
    ]
    const safeTotal = Math.max(0, Number(total) || 0)
    const segments = entries
        .filter((entry) => Number(entry.amount) > 0)
        .slice(0, 5)
        .map((entry, index) => ({ ...entry, color: colors[index] }))
    const shownTotal = segments.reduce((sum, entry) => sum + Number(entry.amount), 0)
    const otherAmount = Math.max(0, safeTotal - shownTotal)

    if (otherAmount > 0) {
        segments.push({
            id: `other-${type}`,
            name: "Khác",
            amount: otherAmount,
            color: "var(--muted-foreground)",
        })
    }

    const circumference = 2 * Math.PI * 36
    let offset = 0

    return (
        <section className="min-w-0 rounded-lg border border-border bg-background/60 p-3">
            <div className="min-w-0">
                <h3 className={`text-sm font-semibold ${typePresentation[type].textClassName}`}>{label}</h3>
                <p className="mt-1 text-sm tabular-nums text-muted-foreground">
                    Tổng {typePresentation[type].label.toLowerCase()}: <strong className={type === "expense" ? "money-expense" : "money-income"}>{formatMoney(safeTotal)} đ</strong>
                </p>
            </div>
            <div className="mt-3 flex min-w-0 flex-col items-center gap-3 sm:flex-row sm:gap-3">
                <div className="relative size-28 shrink-0 sm:size-32">
                    <svg
                        viewBox="0 0 100 100"
                        className="size-full -rotate-90"
                        role="img"
                        aria-label={`Biểu đồ ${label.toLocaleLowerCase("vi")}`}
                    >
                        <circle
                            cx="50"
                            cy="50"
                            r="36"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="22"
                            className="text-muted"
                        />
                        {safeTotal > 0 && segments.map((segment) => {
                            const length = (Number(segment.amount) / safeTotal) * circumference
                            const segmentOffset = offset
                            offset += length

                            return (
                                <circle
                                    key={segment.id}
                                    cx="50"
                                    cy="50"
                                    r="36"
                                    fill="none"
                                    stroke={segment.color}
                                    strokeWidth="22"
                                    strokeDasharray={`${length} ${circumference - length}`}
                                    strokeDashoffset={-segmentOffset}
                                    tabIndex={0}
                                    role="button"
                                    aria-label={`${segment.name}: ${formatMoney(segment.amount)} đ`}
                                    onPointerEnter={() => setHoveredSegment(segment)}
                                    onPointerLeave={() => setHoveredSegment(null)}
                                    onFocus={() => setHoveredSegment(segment)}
                                    onBlur={() => setHoveredSegment(null)}
                                ><title>{segment.name} · {formatMoney(segment.amount)} đ · {(Number(segment.amount) / safeTotal * 100).toFixed(0)}%</title></circle>
                            )
                        })}
                    </svg>
                    {hoveredSegment && <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 w-max max-w-36 -translate-x-1/2 -translate-y-1/2 rounded-md border bg-popover/95 px-2 py-1.5 text-center text-xs text-popover-foreground shadow-md">
                        <strong className="block truncate">{hoveredSegment.name}</strong>
                        <span className={type === "expense" ? "money-expense" : "money-income"}>{formatMoney(hoveredSegment.amount)} đ</span>
                    </div>}
                </div>

                <ul className="w-full min-w-0 flex-1 space-y-2 sm:w-auto">
                    {segments.length > 0 ? segments.map((segment) => {
                        const percent = safeTotal > 0 ? (Number(segment.amount) / safeTotal) * 100 : 0
                        return (
                            <li key={segment.id} className="flex min-w-0 items-center gap-2 text-xs">
                                <span
                                    aria-hidden="true"
                                    className="size-2.5 shrink-0 rounded-full"
                                    style={{ backgroundColor: segment.color }}
                                />
                                <span className="min-w-0 flex-1 truncate" title={segment.name}>{segment.name}</span>
                                <span className="shrink-0 tabular-nums text-muted-foreground">{percent.toFixed(0)}%</span>
                                <span className={type === "expense" ? "money-expense shrink-0" : "money-income shrink-0"}>{formatMoney(segment.amount)} đ</span>
                            </li>
                        )
                    }) : (
                        <li className="text-sm text-muted-foreground">Chưa có dữ liệu.</li>
                    )}
                </ul>
            </div>
        </section>
    )
}

function BreakdownPanel({ title, kind, income, expense, incomeTotal, expenseTotal }) {
    return (
        <section className="space-y-5 rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold">{title}</h2>
            {kind === "category" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                    <PieBreakdownCard
                        label="Chi theo danh mục"
                        entries={expense}
                        total={expenseTotal}
                        type="expense"
                    />
                    <PieBreakdownCard
                        label="Thu theo danh mục"
                        entries={income}
                        total={incomeTotal}
                        type="income"
                    />
                </div>
            ) : (
                <div className="grid gap-5 md:grid-cols-2">
                    <BreakdownList
                        kind={kind}
                        label="Chi tiêu"
                        entries={expense}
                        total={expenseTotal}
                        type="expense"
                    />
                    <BreakdownList
                        kind={kind}
                        label="Thu nhập"
                        entries={income}
                        total={incomeTotal}
                        type="income"
                    />
                </div>
            )}
        </section>
    )
}

function BudgetOverview({ budget }) {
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

function MetricCard({ label, value, icon: Icon, tone, helper }) {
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

function WeeklyFlowChart({ weeks }) {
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

function FinancialInsights({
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

function buildBreakdowns(transactions) {
    const result = {
        income: 0,
        expense: 0,
        categories: { income: new Map(), expense: new Map() },
        wallets: { income: new Map(), expense: new Map() },
    }

    transactions.forEach((transaction) => {
        const type = getTransactionType(transaction)
        if (!type) return

        const amount = Number(transaction.amount)
        if (!Number.isFinite(amount) || amount < 0) return
        result[type] += amount

        const category = transaction.category
        if (category) {
            const id = String(category.id ?? category.name)
            const entry = result.categories[type].get(id) ?? {
                id,
                name: category.name ?? "Không phân loại",
                icon: category.icon,
                amount: 0,
            }
            entry.amount += amount
            result.categories[type].set(id, entry)
        }

        const wallet = transaction.wallet
        if (wallet) {
            const id = String(wallet.id ?? wallet.name)
            const entry = result.wallets[type].get(id) ?? {
                id,
                name: wallet.name ?? "Không xác định",
                icon: wallet.icon,
                amount: 0,
            }
            entry.amount += amount
            result.wallets[type].set(id, entry)
        }
    })

    const toSortedList = (map) => [...map.values()].sort((first, second) => second.amount - first.amount)
    return {
        ...result,
        categories: {
            income: toSortedList(result.categories.income),
            expense: toSortedList(result.categories.expense),
        },
        wallets: {
            income: toSortedList(result.wallets.income),
            expense: toSortedList(result.wallets.expense),
        },
    }
}

function buildWeeklyFlow(transactions, daysInMonth) {
    const weeks = Array.from({ length: Math.ceil(daysInMonth / 7) }, (_, index) => {
        const startDay = index * 7 + 1
        return {
            index: index + 1,
            startDay,
            endDay: Math.min(startDay + 6, daysInMonth),
            income: 0,
            expense: 0,
        }
    })

    transactions.forEach((transaction) => {
        const type = getTransactionType(transaction)
        const day = Number(transaction.date?.slice(8, 10))
        const amount = Number(transaction.amount)
        if (!type || !Number.isInteger(day) || day < 1 || day > daysInMonth || !Number.isFinite(amount) || amount < 0) {
            return
        }
        const week = weeks[Math.floor((day - 1) / 7)]
        if (week) week[type] += amount
    })

    return weeks
}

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
                if (active) setWalletTotal((response.data.data ?? []).reduce((total, wallet) => total + (Number(wallet.current_balance) || 0), 0))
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
                        onClick={() => {
                            setIsLoading(true)
                            setLoadError(false)
                            setReloadToken((token) => token + 1)
                        }}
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
                        onClick={() => {
                            setIsLoading(true)
                            setLoadError(false)
                            setReloadToken((token) => token + 1)
                        }}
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
