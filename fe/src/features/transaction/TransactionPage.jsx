import { createTransactionColumns } from "./columns"
import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import apiService from "@/services/common"
import { useEffect, useMemo, useState } from "react"
import { useGlobalContext } from "@/providers/globalContext"
import { useSearchParams } from "react-router-dom"
import TransactionModal from "./add-modal"
import TransferModal from "./TransferModal"
import TransactionFilterPanel from "./page/TransactionFilterPanel"
import {
    currentMonthDate,
    currentYear,
    defaultFilters,
    filterKeys,
    getData,
    getFiltersFromSearchParams,
    getMonthDateRange,
    getMonthToView,
    getSearchParamsFromFilters,
    loadBalanceHistory,
    loadData,
    loadFilterOptions,
} from "./page/transactionFilters"
import { ArrowRightLeft, CalendarIcon, RefreshCw, Trash2, Plus } from "lucide-react"
import { formatMoney } from "@/utils/common"
import { format, parseISO } from "date-fns"
import { vi } from "date-fns/locale"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { bi } from "@/lib/bilingual"
import { addWalletBalancesAfterTransactions } from "@/features/analytics/financeAnalytics"

export default function TransactionPage() {
    const { hideLoading, openModal, showConfirm, showLoading, showNotification } = useGlobalContext()
    const [searchParams, setSearchParams] = useSearchParams()
    const searchKey = searchParams.toString()
    const activeFilters = getFiltersFromSearchParams(searchParams)
    const [data, setData] = useState([])
    const [totalAmount, setTotalAmount] = useState(0)
    const [allTransactions, setAllTransactions] = useState(null)
    const [balanceHistoryError, setBalanceHistoryError] = useState(false)
    const [wallets, setWallets] = useState([])
    const [categories, setCategories] = useState([])
    const [events, setEvents] = useState([])
    const [filterFormOverride, setFilterFormOverride] = useState(null)
    const [monthToViewOverride, setMonthToViewOverride] = useState(null)
    const [filtersOpen, setFiltersOpen] = useState(false)
    const [selectedIds, setSelectedIds] = useState([])
    const filterForm = filterFormOverride?.searchKey === searchKey
        ? filterFormOverride.filters
        : activeFilters
    const monthToView = monthToViewOverride?.searchKey === searchKey
        ? monthToViewOverride.date
        : getMonthToView(activeFilters)
    const transactionsWithBalance = useMemo(() => (
        allTransactions === null
            ? data.map((transaction) => ({
                ...transaction,
                balance_after: null,
                balance_after_status: balanceHistoryError ? "Không thể tính" : "Đang tải",
            }))
            : addWalletBalancesAfterTransactions(data, wallets, allTransactions)
    ), [allTransactions, balanceHistoryError, data, wallets])

    const reloadBalanceHistory = () =>
        loadBalanceHistory({ setWallets, setAllTransactions, setBalanceHistoryError, showNotification })

    useEffect(() => {
        const filters = getFiltersFromSearchParams(searchParams)
        const hasFilterParams = filterKeys.some((key) => {
            const value = searchParams.get(key)
            return value !== null && value !== ""
        })

        if (!hasFilterParams) {
            setSearchParams(getSearchParamsFromFilters(filters), { replace: true })
            return
        }

        void loadData({
            filters,
            setData,
            setTotalAmount,
            showLoading,
            hideLoading,
            showNotification,
        })
        // Loading and notification callbacks should not refetch unless the URL filters change.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams, setSearchParams])

    useEffect(() => {
        void loadFilterOptions({ setCategories, setEvents, showNotification })
        void loadBalanceHistory({ setWallets, setAllTransactions, setBalanceHistoryError, showNotification })
        // Load filter options once on mount; provider callbacks change identity with loading state.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const refreshReport = async () => {
        const report = await getData(activeFilters)
        setData(report.transactions ?? [])
        setTotalAmount(report.total_amount ?? 0)
        await reloadBalanceHistory()
    }

    const handleTransactionSaved = async () => {
        window.dispatchEvent(new Event("finance:notifications-refresh"))
        try {
            await refreshReport()
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể tải lại danh sách giao dịch",
                "Thay đổi đã được lưu nhưng danh sách chưa tải lại được.",
                "warning"
            )
        }
    }

    useEffect(() => {
        const refreshTransactions = () => { void handleTransactionSaved() }
        window.addEventListener("finance:transactions-refresh", refreshTransactions)
        return () => window.removeEventListener("finance:transactions-refresh", refreshTransactions)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeFilters])

    const applyFilters = (event) => {
        event.preventDefault()

        if (filterForm.from_date && filterForm.to_date && filterForm.from_date > filterForm.to_date) {
            showNotification("Khoảng ngày không hợp lệ", "Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.", "error")
            return
        }

        if (
            filterForm.min_amount !== "" &&
            filterForm.max_amount !== "" &&
            Number(filterForm.min_amount) > Number(filterForm.max_amount)
        ) {
            showNotification("Khoảng tiền không hợp lệ", "Số tiền tối đa phải lớn hơn hoặc bằng số tiền tối thiểu.", "error")
            return
        }

        const nextFilters = { ...filterForm }
        const nextSearchParams = getSearchParamsFromFilters(nextFilters)
        setFilterFormOverride({ searchKey: nextSearchParams.toString(), filters: nextFilters })
        setSearchParams(nextSearchParams)
    }

    const clearFilters = () => {
        const nextSearchParams = getSearchParamsFromFilters(defaultFilters)
        const nextSearchKey = nextSearchParams.toString()
        setFilterFormOverride({ searchKey: nextSearchKey, filters: defaultFilters })
        setMonthToViewOverride({ searchKey: nextSearchKey, date: currentMonthDate })
        setSearchParams(nextSearchParams)
    }

    const applySelectedMonth = () => {
        const nextFilters = {
            ...filterForm,
            ...getMonthDateRange(monthToView.getFullYear(), monthToView.getMonth() + 1),
        }
        const nextSearchParams = getSearchParamsFromFilters(nextFilters)
        const nextSearchKey = nextSearchParams.toString()
        setFilterFormOverride({ searchKey: nextSearchKey, filters: nextFilters })
        setMonthToViewOverride({ searchKey: nextSearchKey, date: monthToView })
        setSearchParams(nextSearchParams)
    }

    const openAddModal = () => {
        openModal("Thêm giao dịch", <TransactionModal onSaved={handleTransactionSaved} />, { loading: true })
    }

    const openTransferModal = (transaction) => {
        openModal(
            transaction ? "Sửa chuyển tiền" : "Chuyển tiền",
            <TransferModal transaction={transaction} onSaved={handleTransactionSaved} />,
            { loading: true }
        )
    }

    const openEditModal = (transaction) => {
        if (transaction.transaction_subtype === "transfer") {
            openTransferModal(transaction)
            return
        }

        openModal(
            "Sửa giao dịch",
            <TransactionModal transaction={transaction} onSaved={handleTransactionSaved} />,
            { loading: true }
        )
    }

    const toggleSelected = (id, isSelected) => {
        setSelectedIds((current) => {
            const alreadySelected = current.some((selectedId) => String(selectedId) === String(id))

            if (isSelected && !alreadySelected) return [...current, id]
            if (!isSelected && alreadySelected) {
                return current.filter((selectedId) => String(selectedId) !== String(id))
            }
            return current
        })
    }

    const toggleAllSelected = (isSelected) => {
        setSelectedIds(isSelected ? data.map((transaction) => transaction.id) : [])
    }

    const deleteTransactions = async (ids) => {
        showLoading()
        try {
            const response = await apiService.delete("transaction/bulk", { ids })
            const result = response.data.data
            const deletedIds = new Set((result.deleted_ids ?? ids).map(String))
            const deletedCount = result.deleted_count ?? ids.length
            setData((current) => current.filter((transaction) => !deletedIds.has(String(transaction.id))))
            setSelectedIds((current) => current.filter((id) => !deletedIds.has(String(id))))
            showNotification("Đã xóa giao dịch", `Đã xóa ${deletedCount} giao dịch.`, "success")

            try {
                await refreshReport()
            } catch (error) {
                console.error(error)
                showNotification(
                    "Không thể tải lại danh sách giao dịch",
                    "Thay đổi đã lưu nhưng danh sách chưa tải lại được.",
                    "warning"
                )
            }
        } catch (error) {
            console.error(error)
            const message = error.response?.data?.message ?? "Không thể xóa giao dịch. Vui lòng thử lại."
            showNotification("Xóa giao dịch thất bại", message, "error")
        } finally {
            hideLoading()
        }
    }

    const confirmDeleteSelected = () => {
        const ids = [...selectedIds]
        if (ids.length === 0) return

        const selectedTransfer = data.some((transaction) =>
            transaction.transaction_subtype === "transfer" &&
            ids.some((id) => String(id) === String(transaction.id))
        )
        const transferWarning = selectedTransfer
            ? " Các dòng chuyển tiền liên kết sẽ được xóa cùng nhau và số dư ví được hoàn lại."
            : ""

        showConfirm(
            "Xóa giao dịch đã chọn?",
            `Bạn có chắc muốn xóa ${ids.length} giao dịch? Thao tác này không thể hoàn tác.${transferWarning}`,
            () => {
                void deleteTransactions(ids)
            }
        )
    }

    const confirmDeleteTransaction = (transaction) => {
        const transferWarning = transaction.transaction_subtype === "transfer"
            ? " Cả hai dòng chuyển tiền sẽ bị xóa và số dư ví được hoàn lại."
            : ""

        showConfirm(
            transaction.transaction_subtype === "transfer" ? "Xóa chuyển tiền?" : "Xóa giao dịch?",
            `Bạn có chắc muốn xóa giao dịch "${transaction.transaction_code || transaction.note}"? Thao tác này không thể hoàn tác.${transferWarning}`,
            () => {
                void deleteTransactions([transaction.id])
            }
        )
    }

    const columns = createTransactionColumns({
        selectedIds,
        onToggleSelected: toggleSelected,
        onToggleAll: toggleAllSelected,
        onEdit: openEditModal,
        onDelete: confirmDeleteTransaction,
    })

    const updateFilter = (key, value) => {
        setFilterFormOverride((current) => {
            const filters = current?.searchKey === searchKey ? current.filters : activeFilters
            return { searchKey, filters: { ...filters, [key]: value } }
        })
    }

    const refreshAll = () => void loadData({
        filters: activeFilters,
        setData,
        setTotalAmount,
        showLoading,
        hideLoading,
        showNotification,
    }).then(() => reloadBalanceHistory())

    return (
        <div className="app-page">
            <header className="app-page-header">
                <div>
                    <h1 className="app-page-title">{bi("Giao dịch", "Transactions")}</h1>
                    <p className="app-page-description">{bi("Theo dõi và lọc các khoản thu, chi và chuyển tiền.", "Track and filter income, expenses and transfers.")}</p>
                </div>
                <div className="app-page-actions">
                    <Button type="button" variant="default" onClick={openAddModal}>
                        <Plus aria-hidden="true" />
                        {bi("Thêm giao dịch", "Add transaction")}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => openTransferModal()}>
                        <ArrowRightLeft aria-hidden="true" />
                        {bi("Chuyển tiền", "Transfer")}
                    </Button>
                    <Button type="button" variant="outline" onClick={refreshAll}>
                        <RefreshCw aria-hidden="true" />
                        {bi("Tải lại", "Refresh")}
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={selectedIds.length === 0}
                        onClick={confirmDeleteSelected}
                    >
                        <Trash2 aria-hidden="true" />
                        {bi(`Xóa đã chọn (${selectedIds.length})`, `Delete selected (${selectedIds.length})`)}
                    </Button>
                </div>
            </header>

            <div className="flex flex-wrap items-end gap-3">
                <div>
                    <Popover>
                        <PopoverTrigger
                            render={
                                <Button
                                    type="button"
                                    variant="outline"
                                    aria-label={bi("Chọn tháng giao dịch", "Select transaction month")}
                                    className="w-56 justify-start rounded-lg text-left font-normal"
                                />
                            }
                        >
                            <CalendarIcon aria-hidden="true" />
                            {format(monthToView, "MMMM yyyy", { locale: vi })}
                        </PopoverTrigger>
                        <PopoverContent className="w-auto rounded-lg p-0" align="start">
                            <Calendar
                                month={monthToView}
                                onMonthChange={(date) => setMonthToViewOverride({ searchKey, date })}
                                locale={vi}
                                captionLayout="dropdown"
                                startMonth={new Date(currentYear - 100, 0)}
                                endMonth={new Date(currentYear + 100, 11)}
                            />
                        </PopoverContent>
                    </Popover>
                </div>
                <Button type="button" onClick={applySelectedMonth}>
                    {bi("Xem tháng", "View month")}
                </Button>
            </div>

            <TransactionFilterPanel
                filtersOpen={filtersOpen}
                onOpenChange={setFiltersOpen}
                filterForm={filterForm}
                wallets={wallets}
                categories={categories}
                events={events}
                updateFilter={updateFilter}
                applyFilters={applyFilters}
                clearFilters={clearFilters}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
                <span className="text-sm text-muted-foreground">
                    Tổng tiền giao dịch phù hợp ({data.length} giao dịch)
                </span>
                <strong className="money-value text-lg">
                    {formatMoney(totalAmount)} VNĐ
                </strong>
            </div>

            <DataTable
                columns={columns}
                data={transactionsWithBalance}
                grouping={["date"]}
                showAllRows
                initialColumnVisibility={{ date: false }}
                groupLabel={(date) => format(parseISO(String(date)), "EEEE, d MMMM yyyy", { locale: vi })}
            />
        </div>
    )
}
