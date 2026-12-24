import { useEffect, useMemo, useState } from "react"
import { CreditCard, RefreshCw } from "lucide-react"
import { Link } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import apiService from "@/services/common"
import { formatMoney } from "@/utils/common"
import { getWalletIconUrl } from "@/utils/walletIcons"
import { bi } from "@/lib/bilingual"
import {
    getCurrentMonth,
    getMonthRange,
    getTransactionType,
    isTransactionInMonth,
} from "@/features/analytics/financeAnalytics"

function getCardTransactionSummary(wallet, transactions, month) {
    const cardTransactions = transactions.filter(
        (transaction) => String(transaction.wallet?.id ?? transaction.wallet_id) === String(wallet.id)
    )
    let monthlyExpense = 0
    let monthlyIncome = 0
    let monthlyPayments = 0

    cardTransactions.forEach((transaction) => {
        const amount = Number(transaction.amount)
        if (!Number.isFinite(amount) || amount < 0) return

        const isCurrentMonth = isTransactionInMonth(transaction, month)
        if (transaction.transaction_subtype === "transfer") {
            if (transaction.transfer_direction === "in") {
                if (isCurrentMonth) monthlyPayments += amount
            }
            return
        }

        const type = getTransactionType(transaction)
        if (type === "expense") {
            if (isCurrentMonth) monthlyExpense += amount
        } else if (type === "income") {
            if (isCurrentMonth) monthlyIncome += amount
        }
    })

    const creditLimit = wallet.credit_limit == null ? null : Number(wallet.credit_limit)
    const used = Math.max(0, Number(wallet.credit_used_amount) || 0)

    return {
        cardTransactions,
        monthlyExpense,
        monthlyIncome,
        monthlyPayments,
        creditLimit,
        used,
        available: creditLimit == null ? null : creditLimit - used,
        usedPercent: creditLimit > 0 ? (used / creditLimit) * 100 : 0,
    }
}

function CardIcon({ wallet }) {
    const iconSrc = getWalletIconUrl(wallet.icon)
    return iconSrc
        ? <img src={iconSrc} alt="" className="size-8 shrink-0 object-contain" />
        : <CreditCard aria-hidden="true" className="size-8 shrink-0 text-muted-foreground" />
}

function Metric({ label, value, tone }) {
    return (
        <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`mt-1 text-sm font-extrabold tabular-nums ${tone ?? "money-value"}`}>{value}</p>
        </div>
    )
}

function CardOverview({ wallet, summary }) {
    const percent = summary.usedPercent
    const isOverLimit = summary.available != null && summary.available < 0

    return (
        <article className="space-y-5 rounded-xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
                <CardIcon wallet={wallet} />
                <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold" title={wallet.name}>{wallet.name}</h2>
                    <p className="text-sm text-muted-foreground">{bi("Thẻ tín dụng", "Credit card")}</p>
                </div>
                {isOverLimit && <Badge variant="destructive">Vượt hạn mức</Badge>}
            </div>

            {summary.creditLimit == null ? (
                <div className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
                    Chưa thiết lập hạn mức cho thẻ này.{" "}
                    <Link to="/wallets" className="font-medium text-primary hover:underline">
                        Cập nhật trong quản lý ví
                    </Link>
                </div>
            ) : (
                <div className="space-y-2">
                    <div className="flex flex-wrap justify-between gap-2 text-sm">
                        <span>
                            Dư nợ ước tính{" "}
                            <strong className={isOverLimit ? "money-expense" : "money-value"}>
                                {formatMoney(summary.used)} đ
                            </strong>
                        </span>
                        <span className="text-muted-foreground">Hạn mức {formatMoney(summary.creditLimit)} đ</span>
                    </div>
                    <div
                        className="h-2 overflow-hidden rounded-full bg-muted"
                        role="progressbar"
                        aria-label={`Mức sử dụng hạn mức ${wallet.name}`}
                        title={`${wallet.name}: dư nợ ${formatMoney(summary.used)} đ / hạn mức ${formatMoney(summary.creditLimit)} đ (${percent.toFixed(0)}%)`}
                        aria-valuenow={Math.min(100, Math.round(percent))}
                        aria-valuemin={0}
                        aria-valuemax={100}
                    >
                        <div
                            className={`h-full rounded-full ${isOverLimit ? "bg-rose-500" : "bg-primary"}`}
                            style={{ width: `${Math.min(100, percent)}%` }}
                        />
                    </div>
                    <p className={`text-xs ${isOverLimit ? "money-expense" : "money-value"}`}>
                        {isOverLimit
                            ? `Vượt ${formatMoney(Math.abs(summary.available))} đ`
                            : `Còn ${formatMoney(summary.available)} đ`}
                        {" "}hạn mức
                    </p>
                </div>
            )}

            <div className="grid gap-2 sm:grid-cols-3">
                <Metric
                    label="Chi trong tháng"
                    value={`${formatMoney(summary.monthlyExpense)} đ`}
                    tone="text-rose-700 dark:text-rose-300"
                />
                <Metric
                    label="Thu / hoàn tiền"
                    value={`${formatMoney(summary.monthlyIncome)} đ`}
                    tone="text-emerald-700 dark:text-emerald-300"
                />
                <Metric
                    label="Thanh toán thẻ"
                    value={`${formatMoney(summary.monthlyPayments)} đ`}
                    tone="text-primary"
                />
            </div>
        </article>
    )
}

function getCardTransactionLabel(transaction) {
    if (transaction.transaction_subtype === "transfer") {
        return transaction.transfer_direction === "in" ? "Thanh toán thẻ" : "Chuyển tiền từ thẻ"
    }

    return transaction.category?.type === "income" ? "Thu / hoàn tiền" : "Chi tiêu"
}

function transactionIsDebit(transaction) {
    if (transaction.transaction_subtype === "transfer") {
        return transaction.transfer_direction === "out"
    }
    return transaction.category?.type === "expense"
}

function formatTransactionDate(value) {
    if (typeof value !== "string") return "Không xác định"
    const date = new Date(`${value.slice(0, 10)}T00:00:00`)
    return Number.isNaN(date.getTime())
        ? "Không xác định"
        : new Intl.DateTimeFormat("vi-VN").format(date)
}

function CardTransactions({ transactions, wallets }) {
    const walletNames = new Map(wallets.map((wallet) => [String(wallet.id), wallet.name]))

    return (
        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
            <div>
                <h2 className="font-semibold">{bi("Giao dịch thẻ trong tháng", "Card transactions this month")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    Gồm chi tiêu, thu/hoàn tiền và các khoản thanh toán thẻ.
                </p>
            </div>
            {transactions.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                    Chưa có giao dịch thẻ trong tháng này.
                </p>
            ) : (
                <>
                <div className="space-y-3 md:hidden">
                    {transactions.map((transaction) => {
                        const isDebit = transactionIsDebit(transaction)
                        return (
                            <article key={transaction.id} className="rounded-lg border border-border p-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="font-medium">{getCardTransactionLabel(transaction)}</p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            <span className="font-mono text-primary">{transaction.transaction_code ?? "Chưa có mã"}</span>
                                            {" · "}{formatTransactionDate(transaction.date)} · {transaction.wallet?.name ?? walletNames.get(String(transaction.wallet_id))}
                                        </p>
                                    </div>
                                    <strong className={`shrink-0 text-right text-sm ${isDebit ? "money-expense" : "money-income"}`}>
                                        {isDebit ? "−" : "+"}{formatMoney(Number(transaction.amount) || 0)} đ
                                    </strong>
                                </div>
                                <p className="mt-2 break-words text-sm text-muted-foreground">
                                    {transaction.note || "Không có ghi chú"}
                                </p>
                            </article>
                        )
                    })}
                </div>
                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[640px] text-sm">
                        <thead className="border-b border-border bg-muted/50 text-left">
                            <tr>
                                <th className="px-3 py-3 font-medium">{bi("Mã", "Code")}</th>
                                <th className="px-3 py-3 font-medium">{bi("Ngày", "Date")}</th>
                                <th className="px-3 py-3 font-medium">{bi("Thẻ", "Card")}</th>
                                <th className="px-3 py-3 font-medium">{bi("Giao dịch", "Transaction")}</th>
                                <th className="px-3 py-3 font-medium">{bi("Ghi chú", "Note")}</th>
                                <th className="px-3 py-3 text-right font-medium">{bi("Số tiền", "Amount")}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {transactions.map((transaction) => {
                                const isDebit = transactionIsDebit(transaction)
                                return (
                                    <tr key={transaction.id}>
                                        <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-primary">{transaction.transaction_code ?? "Chưa có mã"}</td>
                                        <td className="whitespace-nowrap px-3 py-3">{formatTransactionDate(transaction.date)}</td>
                                        <td className="px-3 py-3">{transaction.wallet?.name ?? walletNames.get(String(transaction.wallet_id))}</td>
                                        <td className="px-3 py-3">{getCardTransactionLabel(transaction)}</td>
                                        <td className="max-w-64 truncate px-3 py-3 text-muted-foreground" title={transaction.note}>
                                            {transaction.note || "Không có ghi chú"}
                                        </td>
                                        <td className={`whitespace-nowrap px-3 py-3 text-right ${isDebit ? "money-expense" : "money-income"}`}>
                                            {isDebit ? "−" : "+"}{formatMoney(Number(transaction.amount) || 0)} đ
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
                </>
            )}
        </section>
    )
}

export default function CreditCardPage() {
    const currentMonth = getCurrentMonth()
    const [month, setMonth] = useState(currentMonth)
    const [wallets, setWallets] = useState([])
    const [transactions, setTransactions] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState(false)
    const [reloadToken, setReloadToken] = useState(0)

    useEffect(() => {
        let isActive = true
        const { fromDate, toDate } = getMonthRange(month)

        Promise.all([
            apiService.get("wallet/balances"),
            apiService.get("transaction/report", { from_date: fromDate, to_date: toDate }),
        ])
            .then(([walletResponse, transactionResponse]) => {
                if (!isActive) return
                setWallets(walletResponse.data.data ?? [])
                setTransactions(transactionResponse.data.data.transactions ?? [])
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
    }, [month, reloadToken])

    const cards = useMemo(() => wallets
        .filter((wallet) => wallet.wallet_type === "credit_card")
        .map((wallet) => ({
            wallet,
            summary: getCardTransactionSummary(wallet, transactions, month),
        })), [wallets, transactions, month])

    const currentMonthTransactions = useMemo(() => cards
        .flatMap(({ wallet, summary }) => summary.cardTransactions
            .filter((transaction) => isTransactionInMonth(transaction, month))
            .map((transaction) => ({ ...transaction, wallet })))
        .sort((first, second) => (
            String(second.date).localeCompare(String(first.date))
            || Number(second.id) - Number(first.id)
        )), [cards, month])

    const totals = useMemo(() => cards.reduce((result, { summary }) => ({
        expense: result.expense + summary.monthlyExpense,
        income: result.income + summary.monthlyIncome,
        used: result.used + summary.used,
        available: result.available + (summary.available ?? 0),
        limitCount: result.limitCount + (summary.creditLimit == null ? 0 : 1),
    }), { expense: 0, income: 0, used: 0, available: 0, limitCount: 0 }), [cards])

    return (
        <div className="app-page">
            <header className="app-page-header">
                <div>
                    <h1 className="app-page-title flex items-center gap-2">
                        <CreditCard aria-hidden="true" className="size-6 text-primary" />
                        {bi("Thẻ tín dụng", "Credit cards")}
                    </h1>
                    <p className="app-page-description">{bi("Theo dõi chi tiêu, thu/hoàn tiền và mức sử dụng hạn mức của từng thẻ.", "Track spending, refunds and credit utilization for each card.")}</p>
                </div>
                <div className="flex items-center gap-2">
                    <label className="sr-only" htmlFor="credit-card-month">{bi("Tháng thống kê", "Report month")}</label>
                    <input
                        id="credit-card-month"
                        type="month"
                        max={currentMonth}
                        value={month}
                        onChange={(event) => {
                            if (event.target.value) setMonth(event.target.value)
                        }}
                        className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    />
                    <Button
                        type="button"
                        variant="outline"
                        className="rounded"
                        disabled={isLoading}
                        aria-label="Tải lại thẻ tín dụng"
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
                    <p className="font-medium">{bi("Không thể tải dữ liệu thẻ tín dụng", "Could not load credit card data")}</p>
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
                    Đang tải dữ liệu thẻ...
                </div>
            ) : cards.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border px-4 py-12 text-center">
                    <CreditCard aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
                    <p className="mt-2 font-medium">Chưa có thẻ tín dụng</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Thêm ví có loại “Thẻ tín dụng” để theo dõi chi tiêu.
                    </p>
                    <Button
                        className="mt-4 rounded"
                        render={<Link to="/wallets" />}
                    >
                        Quản lý ví
                    </Button>
                </div>
            ) : (
                <>
                    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Tổng quan thẻ tín dụng">
                        <Metric
                            label={bi("Chi trong tháng", "Spent this month")}
                            value={`${formatMoney(totals.expense)} đ`}
                            tone="text-rose-700 dark:text-rose-300"
                        />
                        <Metric
                            label={bi("Thu / hoàn tiền", "Income / refunds")}
                            value={`${formatMoney(totals.income)} đ`}
                            tone="text-emerald-700 dark:text-emerald-300"
                        />
                        <Metric
                            label={bi("Dư nợ ước tính", "Estimated balance")}
                            value={`${formatMoney(totals.used)} đ`}
                            tone="text-primary"
                        />
                        <Metric
                            label={bi("Hạn mức còn lại", "Available credit")}
                            value={totals.limitCount === cards.length
                                ? `${formatMoney(totals.available)} đ`
                                : "Chưa đủ dữ liệu"}
                            tone={totals.available < 0 ? "text-rose-700 dark:text-rose-300" : "text-emerald-700 dark:text-emerald-300"}
                        />
                    </section>

                    <p className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                        Dư nợ được ước tính từ các khoản chi, thu/hoàn tiền và thanh toán đã ghi nhận trên thẻ.
                    </p>

                    <section className="grid gap-4 xl:grid-cols-2" aria-label="Thông tin từng thẻ tín dụng">
                        {cards.map(({ wallet, summary }) => (
                            <CardOverview key={wallet.id} wallet={wallet} summary={summary} />
                        ))}
                    </section>

                    <CardTransactions transactions={currentMonthTransactions} wallets={wallets} />
                </>
            )}
        </div>
    )
}
