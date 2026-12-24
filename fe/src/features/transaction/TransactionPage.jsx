import { createTransactionColumns } from "./columns"
import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import apiService from "@/services/common"
import { useEffect, useMemo, useState } from "react"
import { useGlobalContext } from "@/providers/globalContext"
import { useSearchParams } from "react-router-dom"
import TransactionModal from './add-modal'
import TransferModal from "./TransferModal"
import { ArrowRightLeft, CalendarIcon, ChevronDown, RefreshCw, Trash2, Plus } from "lucide-react"
import { formatMoney } from "@/utils/common"
import { format, isValid, parseISO } from "date-fns"
import { vi } from "date-fns/locale"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Input } from "@/components/ui/input"
import { bi } from "@/lib/bilingual"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { NumericFormat } from "react-number-format"
import { Collapsible } from "@base-ui/react/collapsible"
import { DynamicIcon, iconNames } from "lucide-react/dynamic"
import { CornerDownRight, Tag } from "lucide-react"
import { orderCategoriesAsTree } from "@/features/category/category-tree"
import { addWalletBalancesAfterTransactions } from "@/features/analytics/financeAnalytics"

const emptyFilters = {
    from_date: "",
    to_date: "",
    transaction_code: "",
    wallet_id: "",
    category_id: "",
    event_id: "",
    min_amount: "",
    max_amount: "",
    note: "",
    type: "",
}

function getMonthDateRange(year, month) {
    return {
        from_date: format(new Date(year, month - 1, 1), "yyyy-MM-dd"),
        to_date: format(new Date(year, month, 0), "yyyy-MM-dd"),
    }
}

const today = new Date()
const currentYear = today.getFullYear()
const currentMonth = today.getMonth() + 1
const currentMonthDate = new Date(currentYear, currentMonth - 1, 1)
const defaultFilters = {
    ...emptyFilters,
    ...getMonthDateRange(currentYear, currentMonth),
}

const filterKeys = Object.keys(emptyFilters)
const allCategoriesValue = "__all_categories__"

function getFiltersFromSearchParams(searchParams) {
    const filters = Object.fromEntries(
        filterKeys.map((key) => [key, searchParams.get(key) ?? ""])
    )

    return filterKeys.some((key) => filters[key] !== "") ? filters : defaultFilters
}

function getSearchParamsFromFilters(filters) {
    return new URLSearchParams(
        Object.entries(filters).filter(([, value]) => value !== "")
    )
}

function parseFilterDate(value) {
    if (!value) return undefined

    const date = parseISO(value)
    return isValid(date) ? date : undefined
}

function getMonthToView(filters) {
    const date = parseFilterDate(filters.from_date) ?? parseFilterDate(filters.to_date)
    return date
        ? new Date(date.getFullYear(), date.getMonth(), 1)
        : currentMonthDate
}

function DateFilter({ id, label, value, onChange, disabled }) {
    const selectedDate = parseFilterDate(value)

    return (
        <label className="space-y-1 text-sm">
            <span className="font-medium">{label}</span>
            <Popover>
                <PopoverTrigger
                    render={
                        <Button
                            id={id}
                            type="button"
                            variant="outline"
                            aria-label={label}
                            className="w-full justify-start rounded text-left font-normal"
                        />
                    }
                >
                    <CalendarIcon aria-hidden="true" />
                    {selectedDate
                        ? format(selectedDate, "PPP", { locale: vi })
                        : <span>Chọn ngày</span>}
                </PopoverTrigger>
                <PopoverContent className="w-auto rounded p-0" align="start">
                    <Calendar
                        mode="single"
                        locale={vi}
                        selected={selectedDate}
                        disabled={disabled}
                        onSelect={(date) => onChange(date ? format(date, "yyyy-MM-dd") : "")}
                    />
                </PopoverContent>
            </Popover>
        </label>
    )
}

function getData(filters) {
    const params = Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== "")
    )

    return apiService.get("transaction/report", params)
        .then((response) => response.data.data)
}

async function loadData({
    filters,
    setData,
    setTotalAmount,
    showLoading,
    hideLoading,
    showNotification,
}) {
    try {
        showLoading()
        const report = await getData(filters)
        setData(report.transactions ?? [])
        setTotalAmount(report.total_amount ?? 0)
    } catch (error) {
        console.error(error)
        const message = error.response?.data?.message ?? "Vui lòng thử lại."
        showNotification("Không thể tải danh sách giao dịch", message, "error")
    } finally {
        hideLoading()
    }
}

async function loadFilterOptions({ setCategories, setEvents, showNotification }) {
    try {
        const [categoryResponse, eventResponse] = await Promise.all([
            apiService.get("category/all"),
            apiService.get("event/all"),
        ])

        setCategories(orderCategoriesAsTree(categoryResponse.data.data ?? []))
        setEvents(eventResponse.data.data ?? [])
    } catch (error) {
        console.error(error)
        showNotification("Không thể tải bộ lọc", "Vui lòng tải lại trang rồi thử lại.", "error")
    }
}

async function loadBalanceHistory({
    setWallets,
    setAllTransactions,
    setBalanceHistoryError,
    showNotification,
}) {
    try {
        const [walletResponse, transactionResponse] = await Promise.all([
            apiService.get("wallet/all"),
            apiService.get("transaction/report"),
        ])
        setWallets(walletResponse.data.data ?? [])
        setAllTransactions(transactionResponse.data.data.transactions ?? [])
        setBalanceHistoryError(false)
    } catch (error) {
        console.error(error)
        setAllTransactions(null)
        setBalanceHistoryError(true)
        showNotification(
            "Không thể tải lịch sử số dư",
            error.response?.data?.message ?? "Không thể tính số dư sau từng giao dịch.",
            "error"
        )
    }
}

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

    const handleTransactionSaved = async () => {
        window.dispatchEvent(new Event("finance:notifications-refresh"));
        try {
            const report = await getData(activeFilters)
            setData(report.transactions ?? [])
            setTotalAmount(report.total_amount ?? 0)
            await loadBalanceHistory({ setWallets, setAllTransactions, setBalanceHistoryError, showNotification })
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
                const report = await getData(activeFilters)
                setData(report.transactions ?? [])
                setTotalAmount(report.total_amount ?? 0)
                await loadBalanceHistory({ setWallets, setAllTransactions, setBalanceHistoryError, showNotification })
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

    const fromDate = parseFilterDate(filterForm.from_date)
    const toDate = parseFilterDate(filterForm.to_date)

    return (
        <div className="app-page">
            <header className="app-page-header">
                <div>
                    <h1 className="app-page-title">{bi("Giao dịch", "Transactions")}</h1>
                    <p className="app-page-description">{bi("Theo dõi và lọc các khoản thu, chi và chuyển tiền.", "Track and filter income, expenses and transfers.")}</p>
                </div>
                <div className="app-page-actions">
                <Button
                    type="button"
                    variant="default"
                    onClick={openAddModal}
                >
                    <Plus aria-hidden="true" />
                    {bi("Thêm giao dịch", "Add transaction")}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => openTransferModal()}
                >
                    <ArrowRightLeft aria-hidden="true" />
                    {bi("Chuyển tiền", "Transfer")}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => void loadData({
                        filters: activeFilters,
                        setData,
                        setTotalAmount,
                        showLoading,
                        hideLoading,
                        showNotification,
                    }).then(() => loadBalanceHistory({
                        setWallets,
                        setAllTransactions,
                        setBalanceHistoryError,
                        showNotification,
                    }))}
                >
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

            <Collapsible.Root
                open={filtersOpen}
                onOpenChange={(open) => setFiltersOpen(open)}
                className="app-panel p-4"
            >
                <div className="flex items-center justify-between gap-2">
                    <h2 className="font-semibold text-card-foreground">{bi("Bộ lọc giao dịch", "Transaction filters")}</h2>
                    <Collapsible.Trigger
                        render={
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                            />
                        }
                    >
                        <ChevronDown
                            aria-hidden="true"
                            className={`transition-transform ${filtersOpen ? "rotate-180" : ""}`}
                        />
                        {filtersOpen ? bi("Thu gọn", "Collapse") : bi("Mở bộ lọc", "Open filters")}
                    </Collapsible.Trigger>
                </div>
                <Collapsible.Panel id="transaction-filter-fields">
                    <form onSubmit={applyFilters} className="mt-4 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="space-y-1 text-sm">
                        <span className="font-medium">Mã giao dịch</span>
                        <Input
                            value={filterForm.transaction_code}
                            onChange={(event) => updateFilter("transaction_code", event.target.value.toUpperCase())}
                            placeholder="Ví dụ: GD-20261224-A1B2"
                            className="font-mono uppercase"
                        />
                    </label>
                    <label className="space-y-1 text-sm">
                        <span className="font-medium">Ghi chú</span>
                        <Input value={filterForm.note} onChange={(event) => updateFilter("note", event.target.value)} placeholder="Tìm trong ghi chú" />
                    </label>
                    <label className="space-y-1 text-sm">
                        <span className="font-medium">Loại giao dịch</span>
                        <select value={filterForm.type} onChange={(event) => updateFilter("type", event.target.value)} className="h-9 w-full rounded border border-input bg-background px-2.5 text-foreground">
                            <option value="">Tất cả thu chi</option><option value="expense">Khoản chi</option><option value="income">Khoản thu</option>
                        </select>
                    </label>
                    <DateFilter
                        id="transaction-filter-from-date"
                        label="Từ ngày"
                        value={filterForm.from_date}
                        disabled={toDate
                            ? { after: toDate }
                            : undefined}
                        onChange={(value) => updateFilter("from_date", value)}
                    />
                    <DateFilter
                        id="transaction-filter-to-date"
                        label="Đến ngày"
                        value={filterForm.to_date}
                        disabled={fromDate
                            ? { before: fromDate }
                            : undefined}
                        onChange={(value) => updateFilter("to_date", value)}
                    />
                    <label className="space-y-1 text-sm">
                        <span className="font-medium">Ví</span>
                        <select
                            value={filterForm.wallet_id}
                            onChange={(event) => updateFilter("wallet_id", event.target.value)}
                            className="h-9 w-full rounded border border-input bg-background px-2.5 text-foreground"
                        >
                            <option value="">Tất cả ví</option>
                            {wallets.map((wallet) => (
                                <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
                            ))}
                        </select>
                    </label>
                    <div className="space-y-1 text-sm">
                        <label htmlFor="transaction-filter-category" className="font-medium">
                            Danh mục
                        </label>
                        <Select
                            value={filterForm.category_id || allCategoriesValue}
                            onValueChange={(value) => updateFilter(
                                "category_id",
                                value === allCategoriesValue ? "" : value ?? ""
                            )}
                            items={[
                                { label: "Tất cả danh mục", value: allCategoriesValue },
                                ...categories.map((category) => ({
                                    label: category.name,
                                    value: String(category.id),
                                })),
                            ]}
                        >
                            <SelectTrigger id="transaction-filter-category" className="w-full rounded">
                                <SelectValue placeholder="Tất cả danh mục" />
                            </SelectTrigger>
                            <SelectContent className="max-h-72 rounded">
                                <SelectItem value={allCategoriesValue}>Tất cả danh mục</SelectItem>
                                <SelectGroup>
                                    <SelectLabel>Danh mục</SelectLabel>
                                    {categories.map((category) => (
                                        <SelectItem key={category.id} value={String(category.id)}>
                                            <span
                                                className="flex items-center gap-2"
                                                style={{ paddingLeft: `${(category.depth ?? 0) * 0.75}rem` }}
                                            >
                                                {category.depth > 0 && (
                                                    <CornerDownRight
                                                        aria-hidden="true"
                                                        className="size-3.5 shrink-0 text-muted-foreground"
                                                    />
                                                )}
                                                {iconNames.includes(category.icon)
                                                    ? <DynamicIcon name={category.icon} aria-hidden="true" className="size-4 shrink-0" />
                                                    : <Tag aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
                                                <span>{category.name}</span>
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                    <label className="space-y-1 text-sm">
                        <span className="font-medium">Sự kiện</span>
                        <select
                            value={filterForm.event_id}
                            onChange={(event) => updateFilter("event_id", event.target.value)}
                            className="h-9 w-full rounded border border-input bg-background px-2.5 text-foreground"
                        >
                            <option value="">Tất cả sự kiện</option>
                            {events.map((event) => (
                                <option key={event.id} value={event.id}>{event.name}</option>
                            ))}
                        </select>
                    </label>
                    <label className="space-y-1 text-sm">
                        <span className="font-medium">Số tiền từ</span>
                        <NumericFormat
                            customInput={Input}
                            value={filterForm.min_amount}
                            thousandSeparator=","
                            decimalScale={0}
                            allowNegative={false}
                            onValueChange={(values) => updateFilter("min_amount", values.value)}
                            placeholder="Không giới hạn"
                            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                        />
                    </label>
                    <label className="space-y-1 text-sm">
                        <span className="font-medium">Số tiền đến</span>
                        <NumericFormat
                            customInput={Input}
                            value={filterForm.max_amount}
                            thousandSeparator=","
                            decimalScale={0}
                            allowNegative={false}
                            onValueChange={(values) => updateFilter("max_amount", values.value)}
                            placeholder="Không giới hạn"
                            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                        />
                    </label>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button type="submit" >
                        {bi("Áp dụng lọc", "Apply filters")}
                    </Button>
                    <Button type="button" variant="outline" className="rounded" onClick={clearFilters}>
                        {bi("Xóa bộ lọc", "Clear filters")}
                    </Button>
                </div>
                    </form>
                </Collapsible.Panel>
            </Collapsible.Root>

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
