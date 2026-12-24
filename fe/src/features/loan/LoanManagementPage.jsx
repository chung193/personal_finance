import { useEffect, useMemo, useState } from "react"
import { createColumnHelper } from "@tanstack/react-table"
import { format, isValid, parseISO } from "date-fns"
import { Check, HandCoins, RefreshCw, Wallet } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/data-table"
import apiService from "@/services/common"
import { useGlobalContext } from "@/providers/globalContext"
import { formatMoney } from "@/utils/common"
import { getWalletIconUrl } from "@/utils/walletIcons"
import { bi } from "@/lib/bilingual"

const columnHelper = createColumnHelper()
const principalLoanTypes = new Set(["borrowing", "lending"])
const OUTSTANDING_EPSILON = 0.01
const loanTabs = [
    { value: "borrowing", label: bi("Đi vay", "Borrowing") },
    { value: "lending", label: bi("Cho vay", "Lending") },
    { value: "all", label: bi("Tất cả", "All") },
]
const statusFilters = [
    { value: "all", label: bi("Mọi trạng thái", "All statuses") },
    { value: "pending", label: bi("Chưa hoàn thành", "Pending") },
    { value: "completed", label: bi("Đã hoàn thành", "Completed") },
]

const loanTypeLabels = {
    borrowing: "Đi vay",
    borrowing_repayment: "Trả nợ",
    lending: "Cho vay",
    lending_repayment: "Thu hồi cho vay",
}

function getData() {
    return apiService.get("transaction/report")
        .then((response) => response.data.data.transactions ?? [])
}

function matchesLoanTab(transaction, activeTab) {
    if (activeTab === "all") return true

    return activeTab === "borrowing"
        ? transaction.loan_type === "borrowing" || transaction.loan_type === "borrowing_repayment"
        : transaction.loan_type === "lending" || transaction.loan_type === "lending_repayment"
}

function remainingAmount(transaction) {
    const value = Number(transaction.remaining_amount)
    if (Number.isFinite(value)) return Math.max(0, value)

    // Keep compatibility with older API responses while the backend is deployed.
    return transaction.status === "pending" ? Number(transaction.amount || 0) : 0
}

function isOutstanding(transaction) {
    return principalLoanTypes.has(transaction.loan_type)
        && remainingAmount(transaction) >= OUTSTANDING_EPSILON
}

function createLoanColumns(onStatusChange) {
    return [
        columnHelper.accessor("date", {
            header: bi("Ngày", "Date"),
            meta: { label: bi("Ngày", "Date") },
            cell: ({ getValue }) => {
                const value = getValue()
                const date = typeof value === "string" ? parseISO(value) : null
                return date && isValid(date) ? format(date, "dd/MM/yyyy") : "Không xác định"
            },
        }),
        columnHelper.accessor("transaction_code", {
            header: bi("Mã giao dịch", "Transaction code"),
            meta: { label: bi("Mã giao dịch", "Transaction code") },
            cell: ({ getValue }) => <span className="font-mono text-xs font-semibold text-primary">{getValue() ?? "Chưa có mã"}</span>,
        }),
        columnHelper.accessor("loan_type", {
            header: bi("Loại giao dịch", "Transaction type"),
            meta: { label: bi("Loại giao dịch", "Transaction type") },
            cell: ({ getValue }) => loanTypeLabels[getValue()] ?? "Không xác định",
        }),
        columnHelper.accessor("note", {
            header: bi("Ghi chú", "Note"),
            meta: { label: bi("Ghi chú", "Note") },
            cell: ({ getValue }) => {
                const note = getValue()
                return typeof note === "string" && note.trim() ? note : "Không có ghi chú"
            },
        }),
        columnHelper.accessor("wallet.name", {
            header: bi("Ví", "Wallet"),
            meta: { label: bi("Ví", "Wallet") },
            cell: ({ row, getValue }) => {
                const wallet = row.original.wallet
                const iconSrc = getWalletIconUrl(wallet?.icon)

                return (
                    <div className="flex items-center gap-2">
                        {iconSrc
                            ? <img src={iconSrc} alt="" className="size-5 shrink-0 object-contain" />
                            : <Wallet aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
                        <span>{wallet?.name ?? getValue() ?? "Không xác định"}</span>
                    </div>
                )
            },
        }),
        columnHelper.accessor("amount", {
            header: bi("Số tiền", "Amount"),
            meta: { label: bi("Số tiền", "Amount") },
            cell: ({ row, getValue }) => {
                const incoming = row.original.category?.type === "income"
                return (
                    <strong className={incoming
                        ? "money-income"
                        : "money-expense"}
                    >
                        {incoming ? "+" : "-"}{formatMoney(getValue())}
                    </strong>
                )
            },
        }),
        columnHelper.accessor("status", {
            header: bi("Trạng thái", "Status"),
            meta: { label: bi("Trạng thái", "Status") },
            cell: ({ row }) => {
                return isOutstanding(row.original)
                    ? (
                        <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
                            Chưa hoàn thành
                        </Badge>
                    )
                    : (
                        <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                            Đã hoàn thành
                        </Badge>
                    )
            },
        }),
        columnHelper.display({
            id: "actions",
            header: bi("Thao tác", "Actions"),
            enableHiding: false,
            cell: ({ row }) => {
                const transaction = row.original
                if (!principalLoanTypes.has(transaction.loan_type)) return null
                if (!isOutstanding(transaction)) return null
                return (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded"
                        aria-label={`Tạo giao dịch hoàn trả và hoàn thành: ${transaction.transaction_code || transaction.note || transaction.id}`}
                        onClick={() => onStatusChange(transaction)}
                    >
                        <Check aria-hidden="true" />
                        Hoàn thành
                    </Button>
                )
            },
        }),
    ]
}

export default function LoanManagementPage() {
    const { hideLoading, showLoading, showNotification } = useGlobalContext()
    const [transactions, setTransactions] = useState([])
    const [activeTab, setActiveTab] = useState("all")
    const [statusFilter, setStatusFilter] = useState("all")

    useEffect(() => {
        let isActive = true

        async function loadTransactions() {
            try {
                showLoading()
                const data = await getData()
                if (isActive) setTransactions(data.filter((transaction) => transaction.loan_type))
            } catch (error) {
                console.error(error)
                showNotification(
                    "Không thể tải giao dịch vay",
                    error.response?.data?.message ?? "Vui lòng thử lại.",
                    "error"
                )
            } finally {
                hideLoading()
            }
        }

        void loadTransactions()

        return () => {
            isActive = false
        }
        // Load once on mount; provider callbacks change identity with loading state.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const visibleTransactions = useMemo(() => transactions
        .filter((transaction) => matchesLoanTab(transaction, activeTab))
        .filter((transaction) => statusFilter === "all" || (
            statusFilter === "pending"
                ? transaction.status === "pending"
                : transaction.status !== "pending"
        )), [
        transactions,
        activeTab,
        statusFilter,
    ])

    const tabCounts = useMemo(() => ({
        borrowing: transactions.filter((transaction) => matchesLoanTab(transaction, "borrowing")).length,
        lending: transactions.filter((transaction) => matchesLoanTab(transaction, "lending")).length,
        all: transactions.length,
    }), [transactions])

    const principalTransactions = transactions.filter((transaction) => principalLoanTypes.has(transaction.loan_type))
    const pendingTransactions = principalTransactions.filter(isOutstanding)
    const completedTransactions = principalTransactions.filter((transaction) => !isOutstanding(transaction))

    const updateStatus = async (transaction) => {
        showLoading()
        try {
            const response = await apiService.patch(`transaction/${transaction.id}/status`, {
                status: "completed",
            })
            const { transaction: updatedTransaction, repayment } = response.data.data
            setTransactions((current) => {
                const updated = current.map((item) => (
                    item.id === updatedTransaction.id ? updatedTransaction : item
                ))
                if (!repayment || updated.some((item) => item.id === repayment.id)) return updated
                return [repayment, ...updated]
            })
            showNotification(
                "Đã cập nhật trạng thái",
                repayment
                    ? "Đã thêm giao dịch hoàn trả và liên kết với khoản gốc."
                    : "Khoản vay đã được tất toán bằng các giao dịch đã có.",
                "success"
            )
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể cập nhật trạng thái",
                error.response?.data?.message ?? "Vui lòng thử lại.",
                "error"
            )
        } finally {
            hideLoading()
        }
    }

    const columns = createLoanColumns(updateStatus)

    return (
        <div className="app-page">
            <header className="app-page-header">
                <div>
                    <h1 className="app-page-title flex items-center gap-2">
                        <HandCoins aria-hidden="true" className="size-6 text-primary" />
                        {bi("Quản lý đi vay và cho vay", "Borrowing and lending")}
                    </h1>
                    <p className="app-page-description">{bi("Lịch sử giao dịch từ trước đến nay và trạng thái hoàn thành của từng khoản.", "Transaction history and repayment status for each loan.")}</p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    className="rounded"
                    onClick={async () => {
                        showLoading()
                        try {
                            setTransactions((await getData()).filter((transaction) => transaction.loan_type))
                        } catch (error) {
                            console.error(error)
                            showNotification("Không thể tải giao dịch vay", "Vui lòng thử lại.", "error")
                        } finally {
                            hideLoading()
                        }
                    }}
                >
                    <RefreshCw aria-hidden="true" />
                    {bi("Tải lại", "Refresh")}
                </Button>
            </header>

            <section className="grid gap-3 sm:grid-cols-3" aria-label="Tổng quan khoản vay">
                <div className="app-panel p-4">
                <p className="text-sm text-muted-foreground">{bi("Khoản chưa hoàn thành", "Pending items")}</p>
                    <p className="mt-1 text-2xl font-semibold">{pendingTransactions.length}</p>
                </div>
                <div className="app-panel p-4">
                <p className="text-sm text-muted-foreground">{bi("Tổng tiền chưa hoàn thành", "Total outstanding")}</p>
                    <p className="money-expense mt-1 text-2xl">{formatMoney(
                        pendingTransactions.reduce((sum, transaction) => sum + remainingAmount(transaction), 0)
                    )}</p>
                </div>
                <div className="app-panel p-4">
                <p className="text-sm text-muted-foreground">{bi("Khoản đã hoàn thành", "Completed items")}</p>
                    <p className="mt-1 text-2xl font-semibold">{completedTransactions.length}</p>
                </div>
            </section>

            <p className="text-sm text-muted-foreground">
                Hoàn thành sẽ thêm giao dịch trả nợ/thu hồi cho phần còn thiếu và liên kết giao dịch đó với khoản gốc.
            </p>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc loại vay">
                {loanTabs.map((tab) => (
                    <Button
                        key={tab.value}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === tab.value}
                        variant={activeTab === tab.value ? "default" : "outline"}
                        className="rounded"
                        onClick={() => setActiveTab(tab.value)}
                    >
                        {tab.label}
                        <span className="ml-1 text-xs opacity-80">({tabCounts[tab.value]})</span>
                    </Button>
                ))}
            </div>

            <div className="flex flex-wrap gap-2" aria-label="Lọc trạng thái">
                {statusFilters.map((filter) => (
                    <Button
                        key={filter.value}
                        type="button"
                        variant={statusFilter === filter.value ? "secondary" : "ghost"}
                        size="sm"
                        className="rounded"
                        aria-pressed={statusFilter === filter.value}
                        onClick={() => setStatusFilter(filter.value)}
                    >
                        {filter.label}
                    </Button>
                ))}
            </div>

            {visibleTransactions.length > 0
                ? (
                    <DataTable
                        columns={columns}
                        data={visibleTransactions}
                        showAllRows
                    />
                )
                : (
                    <div className="rounded-lg border border-dashed border-border bg-card px-4 py-12 text-center">
                        <p className="font-medium">Không có giao dịch phù hợp</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Thử chọn loại vay hoặc trạng thái khác.
                        </p>
                    </div>
                )}
        </div>
    )
}
