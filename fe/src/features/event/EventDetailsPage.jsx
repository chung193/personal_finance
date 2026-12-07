import { useEffect, useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowLeft, ArrowRightLeft, CalendarDays, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/data-table"
import { useGlobalContext } from "@/providers/globalProvider"
import apiService from "@/services/common"
import { formatMoney } from "@/utils/common"
import { createTransactionColumns } from "@/features/transaction/columns"
import TransactionModal from "@/features/transaction/add-modal"
import TransferModal from "@/features/transaction/TransferModal"
import EventModal from "./EventModal"
import { bi } from "@/lib/bilingual"

async function fetchEventDetails(eventId) {
    const [eventResponse, transactionResponse] = await Promise.all([
        apiService.get(`event/${eventId}`),
        apiService.get("transaction/report", { event_id: eventId }),
    ])

    return {
        event: eventResponse.data.data,
        transactions: transactionResponse.data.data.transactions ?? [],
    }
}

function formatEventDates(event) {
    if (event.start_date && event.end_date) {
        return `${event.start_date} – ${event.end_date}`
    }
    return event.start_date ?? event.end_date ?? "Chưa đặt thời gian"
}

export default function EventDetailsPage() {
    const { id } = useParams()
    const { hideLoading, openModal, showConfirm, showLoading, showNotification } = useGlobalContext()
    const [event, setEvent] = useState(null)
    const [transactions, setTransactions] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState(false)
    const [selectedIds, setSelectedIds] = useState([])

    const loadDetails = async (withSpinner = true) => {
        if (withSpinner) showLoading()
        try {
            const details = await fetchEventDetails(id)
            setEvent(details.event)
            setTransactions(details.transactions)
            setSelectedIds([])
            setLoadError(false)
        } catch (error) {
            console.error(error)
            setLoadError(true)
            showNotification(
                "Không thể tải sự kiện",
                error.response?.data?.message ?? "Vui lòng thử lại.",
                "error"
            )
        } finally {
            if (withSpinner) hideLoading()
            setIsLoading(false)
        }
    }

    useEffect(() => {
        let isActive = true
        fetchEventDetails(id)
            .then((details) => {
                if (!isActive) return
                setEvent(details.event)
                setTransactions(details.transactions)
                setLoadError(false)
            })
            .catch((error) => {
                if (!isActive) return
                console.error(error)
                setLoadError(true)
                showNotification(
                    "Không thể tải sự kiện",
                    error.response?.data?.message ?? "Vui lòng thử lại.",
                    "error"
                )
            })
            .finally(() => {
                if (isActive) setIsLoading(false)
            })

        return () => {
            isActive = false
        }
        // Load once per route id; provider callbacks change identity as loading state changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id])

    const totals = useMemo(() => transactions.reduce((result, transaction) => {
        if (transaction.transaction_subtype === "transfer") return result
        if (transaction.category?.type === "income") result.income += Number(transaction.amount || 0)
        if (transaction.category?.type === "expense") result.expense += Number(transaction.amount || 0)
        return result
    }, { income: 0, expense: 0 }), [transactions])

    const refreshAfterSave = async () => loadDetails(false)

    const openAddTransaction = () => {
        openModal(
            "Thêm giao dịch trong sự kiện",
            <TransactionModal eventId={id} onSaved={refreshAfterSave} />,
            { loading: true }
        )
    }

    const openEditTransaction = (transaction) => {
        if (transaction.transaction_subtype === "transfer") {
            openModal(
                "Sửa chuyển tiền trong sự kiện",
                <TransferModal transaction={transaction} onSaved={refreshAfterSave} />,
                { loading: true }
            )
            return
        }

        openModal(
            "Sửa giao dịch trong sự kiện",
            <TransactionModal transaction={transaction} eventId={id} onSaved={refreshAfterSave} />,
            { loading: true }
        )
    }

    const toggleSelected = (transactionId, isSelected) => {
        setSelectedIds((current) => {
            const exists = current.some((selectedId) => String(selectedId) === String(transactionId))
            if (isSelected && !exists) return [...current, transactionId]
            if (!isSelected && exists) return current.filter((selectedId) => String(selectedId) !== String(transactionId))
            return current
        })
    }

    const toggleAllSelected = (isSelected) => {
        setSelectedIds(isSelected ? transactions.map((transaction) => transaction.id) : [])
    }

    const deleteTransactions = async (ids) => {
        showLoading()
        try {
            await apiService.delete("transaction/bulk", { ids })
            showNotification("Đã xóa giao dịch", `Đã xóa ${ids.length} giao dịch.`, "success")
            await loadDetails(false)
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể xóa giao dịch",
                error.response?.data?.message ?? "Vui lòng thử lại.",
                "error"
            )
        } finally {
            hideLoading()
        }
    }

    const confirmDelete = (transaction) => {
        const transferNotice = transaction.transaction_subtype === "transfer"
            ? " Cả hai dòng chuyển tiền liên kết sẽ bị xóa."
            : ""
        showConfirm(
            transaction.transaction_subtype === "transfer" ? "Xóa chuyển tiền?" : "Xóa giao dịch?",
            `Bạn có chắc muốn xóa giao dịch “${transaction.note || transaction.id}”?${transferNotice}`,
            () => void deleteTransactions([transaction.id])
        )
    }

    const confirmDeleteSelected = () => {
        if (selectedIds.length === 0) return
        const containsTransfer = transactions.some((transaction) => (
            transaction.transaction_subtype === "transfer"
            && selectedIds.some((selectedId) => String(selectedId) === String(transaction.id))
        ))
        showConfirm(
            "Xóa giao dịch đã chọn?",
            `Bạn có chắc muốn xóa ${selectedIds.length} giao dịch?${containsTransfer
                ? " Các dòng chuyển tiền liên kết sẽ bị xóa cùng."
                : ""}`,
            () => void deleteTransactions([...selectedIds])
        )
    }

    const columns = createTransactionColumns({
        selectedIds,
        onToggleSelected: toggleSelected,
        onToggleAll: toggleAllSelected,
        onEdit: openEditTransaction,
        onDelete: confirmDelete,
    })

    const openEditEvent = () => {
        if (!event) return
        openModal(
            "Sửa sự kiện",
            <EventModal event={event} onSaved={refreshAfterSave} />
        )
    }

    return (
        <div className="app-page">
            <div className="app-page-header">
                <div className="space-y-2">
                    <Link
                        to="/events"
                        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft aria-hidden="true" className="size-4" />
                        {bi("Danh sách sự kiện", "Events list")}
                    </Link>
                    <div>
                        <h1 className="app-page-title">
                            {event?.name ?? (isLoading ? bi("Đang tải sự kiện...", "Loading event...") : bi("Không tìm thấy sự kiện", "Event not found"))}
                        </h1>
                        {event?.description && (
                            <p className="mt-1 text-sm text-muted-foreground">{event.description}</p>
                        )}
                        {event && (
                            <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                                <CalendarDays aria-hidden="true" className="size-4" />
                                {formatEventDates(event)}
                            </p>
                        )}
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    {event && (
                        <Button type="button" variant="outline" className="rounded" onClick={openEditEvent}>
                            <Pencil aria-hidden="true" />
                            {bi("Sửa sự kiện", "Edit event")}
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="outline"
                        className="rounded"
                        disabled={isLoading}
                        onClick={() => void loadDetails()}
                    >
                        <RefreshCw aria-hidden="true" />
                        {bi("Tải lại", "Refresh")}
                    </Button>
                    <Button type="button" className="rounded" disabled={!event} onClick={openAddTransaction}>
                        <Plus aria-hidden="true" />
                        {bi("Thêm giao dịch", "Add transaction")}
                    </Button>
                </div>
            </div>

            {event && (
                <section className="grid gap-3 sm:grid-cols-3" aria-label="Tổng quan giao dịch sự kiện">
                    <div className="app-panel p-4">
                        <p className="text-sm text-muted-foreground">{bi("Số giao dịch", "Transactions")}</p>
                        <p className="mt-1 text-2xl font-semibold">{transactions.length}</p>
                    </div>
                    <div className="app-panel p-4">
                        <p className="text-sm text-muted-foreground">{bi("Tổng chi", "Total expenses")}</p>
                        <p className="mt-1 text-2xl font-semibold text-rose-700 dark:text-rose-300">
                            {formatMoney(totals.expense)} đ
                        </p>
                    </div>
                    <div className="app-panel p-4">
                        <p className="text-sm text-muted-foreground">{bi("Tổng thu", "Total income")}</p>
                        <p className="mt-1 text-2xl font-semibold text-emerald-700 dark:text-emerald-300">
                            {formatMoney(totals.income)} đ
                        </p>
                    </div>
                </section>
            )}

            {selectedIds.length > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
                    <p className="text-sm">Đã chọn {selectedIds.length} giao dịch</p>
                    <Button type="button" variant="destructive" className="rounded" onClick={confirmDeleteSelected}>
                        <Trash2 aria-hidden="true" />
                        {bi("Xóa đã chọn", "Delete selected")}
                    </Button>
                </div>
            )}

            {isLoading ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
                    Đang tải giao dịch...
                </div>
            ) : loadError ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center">
                    <p className="font-medium">Không thể tải sự kiện hoặc giao dịch</p>
                    <p className="mt-1 text-sm text-muted-foreground">Kiểm tra lại sự kiện và thử tải lại.</p>
                </div>
            ) : transactions.length > 0 ? (
                <DataTable columns={columns} data={transactions} showAllRows />
            ) : (
                <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center">
                    <ArrowRightLeft aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
                    <p className="mt-2 font-medium">Sự kiện chưa có giao dịch</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Thêm giao dịch tại đây để tự động gắn giao dịch vào sự kiện này.
                    </p>
                </div>
            )}
        </div>
    )
}
