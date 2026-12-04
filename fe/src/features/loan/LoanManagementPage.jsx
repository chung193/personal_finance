import { useEffect, useMemo, useState } from "react"
import { createColumnHelper } from "@tanstack/react-table"
import { format, isValid, parseISO } from "date-fns"
import { vi } from "date-fns/locale"
import { Check, HandCoins, RefreshCw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/data-table"
import apiService from "@/services/common"
import { useGlobalContext } from "@/providers/globalProvider"
import { formatMoney } from "@/utils/common"

const columnHelper = createColumnHelper()
const principalLoanTypes = new Set(["borrowing", "lending"])
const loanTabs = [
    { value: "borrowing", label: "Đi vay" },
    { value: "lending", label: "Cho vay" },
    { value: "all", label: "Tất cả" },
]
const statusFilters = [
    { value: "all", label: "Mọi trạng thái" },
    { value: "pending", label: "Chưa hoàn thành" },
    { value: "completed", label: "Đã hoàn thành" },
]

const loanTypeLabels = {
    borrowing: "Đi vay",
    borrowing_repayment: "Trả nợ",
    lending: "Cho vay",
    lending_repayment: "Thu hồi cho vay",
}

function getData() {
    return apiService.getNoAuth("transaction/report")
        .then((response) => response.data.data.transactions ?? [])
}

function matchesLoanTab(transaction, activeTab) {
    if (activeTab === "all") return true

    return activeTab === "borrowing"
        ? transaction.loan_type === "borrowing" || transaction.loan_type === "borrowing_repayment"
        : transaction.loan_type === "lending" || transaction.loan_type === "lending_repayment"
}

function formatDateGroup(value) {
    const date = parseISO(String(value))
    return isValid(date) ? format(date, "EEEE, d MMMM yyyy", { locale: vi }) : String(value)
}

function createLoanColumns(onStatusChange) {
    return [
        columnHelper.accessor("date", {
            header: "Ngày",
            meta: { label: "Ngày" },
            cell: ({ getValue }) => {
                const value = getValue()
                const date = typeof value === "string" ? parseISO(value) : null
                return date && isValid(date) ? format(date, "dd/MM/yyyy") : "Không xác định"
            },
        }),
        columnHelper.accessor("loan_type", {
            header: "Loại giao dịch",
            meta: { label: "Loại giao dịch" },
            cell: ({ getValue }) => loanTypeLabels[getValue()] ?? "Không xác định",
        }),
        columnHelper.accessor("loan_transaction_id", {
            header: "Liên kết khoản gốc",
            meta: { label: "Liên kết khoản gốc" },
            cell: ({ row, getValue }) => {
                if (principalLoanTypes.has(row.original.loan_type)) return "Khoản gốc"
                const loanTransactionId = getValue()
                return loanTransactionId ? `Khoản #${loanTransactionId}` : "Chưa ghép"
            },
        }),
        columnHelper.accessor("note", {
            header: "Ghi chú",
            meta: { label: "Ghi chú" },
            cell: ({ getValue }) => {
                const note = getValue()
                return typeof note === "string" && note.trim() ? note : "Không có ghi chú"
            },
        }),
        columnHelper.accessor("wallet.name", {
            header: "Ví",
            meta: { label: "Ví" },
            cell: ({ getValue }) => getValue() ?? "Không xác định",
        }),
        columnHelper.accessor("amount", {
            header: "Số tiền",
            meta: { label: "Số tiền" },
            cell: ({ row, getValue }) => {
                const incoming = row.original.category?.type === "income"
                return (
                    <strong className={incoming
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-rose-700 dark:text-rose-300"}
                    >
                        {incoming ? "+" : "-"}{formatMoney(getValue())}
                    </strong>
                )
            },
        }),
        columnHelper.accessor("status", {
            header: "Trạng thái",
            meta: { label: "Trạng thái" },
            cell: ({ row, getValue }) => {
                if (!principalLoanTypes.has(row.original.loan_type)) {
                    return (
                        <Badge variant="outline" className="border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300">
                            Đã ghi nhận
                        </Badge>
                    )
                }

                return getValue() === "pending"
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
            header: "Thao tác",
            enableHiding: false,
            cell: ({ row }) => {
                const transaction = row.original
                if (!principalLoanTypes.has(transaction.loan_type)) return null
                if (transaction.status !== "pending") return null
                return (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded"
                        aria-label={`Tạo giao dịch hoàn trả và hoàn thành: ${transaction.note || transaction.id}`}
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
        .filter((transaction) => statusFilter === "all" || transaction.status === statusFilter), [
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
    const pendingTransactions = principalTransactions.filter((transaction) => transaction.status === "pending")
    const completedTransactions = principalTransactions.filter((transaction) => transaction.status === "completed")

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
        <div className="container mx-auto space-y-6 py-8">
            <header className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                        <HandCoins aria-hidden="true" className="size-6 text-indigo-600 dark:text-indigo-400" />
                        Quản lý đi vay và cho vay
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Lịch sử giao dịch từ trước đến nay và trạng thái hoàn thành của từng khoản.
                    </p>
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
                    Tải lại
                </Button>
            </header>

            <section className="grid gap-3 sm:grid-cols-3" aria-label="Tổng quan khoản vay">
                <div className="rounded-lg border border-border bg-card p-4">
                    <p className="text-sm text-muted-foreground">Khoản chưa hoàn thành</p>
                    <p className="mt-1 text-2xl font-semibold">{pendingTransactions.length}</p>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                    <p className="text-sm text-muted-foreground">Tổng tiền chưa hoàn thành</p>
                    <p className="mt-1 text-2xl font-semibold">{formatMoney(
                        pendingTransactions.reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0)
                    )}</p>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                    <p className="text-sm text-muted-foreground">Khoản đã hoàn thành</p>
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
                        grouping={["date"]}
                        groupLabel={formatDateGroup}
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
