import { format, isValid, parseISO } from "date-fns"
import apiService from "@/services/common"
import { orderCategoriesAsTree } from "@/features/category/category-tree"

export const emptyFilters = {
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

export const filterKeys = Object.keys(emptyFilters)
export const allCategoriesValue = "__all_categories__"

export function getMonthDateRange(year, month) {
    return {
        from_date: format(new Date(year, month - 1, 1), "yyyy-MM-dd"),
        to_date: format(new Date(year, month, 0), "yyyy-MM-dd"),
    }
}

const today = new Date()
export const currentYear = today.getFullYear()
const currentMonth = today.getMonth() + 1
export const currentMonthDate = new Date(currentYear, currentMonth - 1, 1)

export const defaultFilters = {
    ...emptyFilters,
    ...getMonthDateRange(currentYear, currentMonth),
}

export function getFiltersFromSearchParams(searchParams) {
    const filters = Object.fromEntries(
        filterKeys.map((key) => [key, searchParams.get(key) ?? ""])
    )

    return filterKeys.some((key) => filters[key] !== "") ? filters : defaultFilters
}

export function getSearchParamsFromFilters(filters) {
    return new URLSearchParams(
        Object.entries(filters).filter(([, value]) => value !== "")
    )
}

export function parseFilterDate(value) {
    if (!value) return undefined

    const date = parseISO(value)
    return isValid(date) ? date : undefined
}

export function getMonthToView(filters) {
    const date = parseFilterDate(filters.from_date) ?? parseFilterDate(filters.to_date)
    return date
        ? new Date(date.getFullYear(), date.getMonth(), 1)
        : currentMonthDate
}

export function getData(filters) {
    const params = Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== "")
    )

    return apiService.get("transaction/report", params)
        .then((response) => response.data.data)
}

export async function loadData({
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

export async function loadFilterOptions({ setCategories, setEvents, showNotification }) {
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

export async function loadBalanceHistory({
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
