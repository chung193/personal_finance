import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { CalendarDays, CornerDownRight, Copy, PiggyBank, Plus, RefreshCw, Save, Tags, Trash2 } from "lucide-react"
import { DynamicIcon, iconNames } from "lucide-react/dynamic"
import { NumericFormat } from "react-number-format"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useGlobalContext } from "@/providers/globalContext"
import apiService from "@/services/common"
import { formatMoney } from "@/utils/common"
import { orderCategoriesAsTree } from "@/features/category/category-tree"
import { bi } from "@/lib/bilingual"

function currentMonth() {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

function budgetItemsFromResponse(response) {
    return response.data.data.budgets.map((item) => ({
        ...item,
        amount: String(item.amount),
    }))
}

function getErrorMessage(error, fallback) {
    if (error.response?.status === 401) {
        return "Vui lòng đăng nhập để xem và quản lý ngân sách."
    }

    return error.response?.data?.message ?? fallback
}

export default function BudgetPage() {
    const [searchParams] = useSearchParams()
    const { hideLoading, showConfirm, showLoading, showNotification } = useGlobalContext()
    const [month, setMonth] = useState(() => /^\d{4}-\d{2}$/.test(searchParams.get("month") || "") ? searchParams.get("month") : currentMonth())

    useEffect(() => {
        const target = searchParams.get("month")
        if (/^\d{4}-\d{2}$/.test(target || "")) setMonth(target)
    }, [searchParams])
    const [budgets, setBudgets] = useState([])
    const [categories, setCategories] = useState([])
    const [selectedCategoryId, setSelectedCategoryId] = useState("")
    const [newAmount, setNewAmount] = useState("")
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState(false)
    const [isDirty, setIsDirty] = useState(false)

    const totals = useMemo(() => {
        const total_budget = budgets.reduce((sum, item) => sum + Number(item.amount || 0), 0)
        const total_spent = budgets.reduce((sum, item) => sum + Number(item.spent || 0), 0)

        return {
            total_budget,
            total_spent,
            total_remaining: total_budget - total_spent,
        }
    }, [budgets])
    const assignedCategoryIds = useMemo(
        () => new Set(budgets.map((item) => String(item.category_id))),
        [budgets]
    )
    const availableCategories = useMemo(
        () => categories.filter((category) => !assignedCategoryIds.has(String(category.id))),
        [categories, assignedCategoryIds]
    )

    const fetchMonth = async (targetMonth) => {
        const [budgetResponse, categoryResponse] = await Promise.all([
            apiService.get("budget", { month: targetMonth }),
            apiService.get("budget/categories"),
        ])

        return {
            budgets: budgetItemsFromResponse(budgetResponse),
            categories: orderCategoriesAsTree(categoryResponse.data.data ?? []),
        }
    }

    useEffect(() => {
        let isActive = true
        fetchMonth(month)
            .then((data) => {
                if (!isActive) return
                setBudgets(data.budgets)
                setCategories(data.categories)
                setIsDirty(false)
                setLoadError(false)
            })
            .catch((error) => {
                if (!isActive) return
                console.error(error)
                setBudgets([])
                setCategories([])
                setIsDirty(false)
                setLoadError(true)
                showNotification(
                    "Không thể tải ngân sách",
                    getErrorMessage(error, "Vui lòng thử lại."),
                    "error"
                )
            })
            .finally(() => {
                if (isActive) setIsLoading(false)
            })

        return () => {
            isActive = false
        }
        // Load when the selected month changes; notification callback identity is not relevant.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [month])

    const loadMonth = async (targetMonth) => {
        setIsLoading(true)
        try {
            const data = await fetchMonth(targetMonth)
            setBudgets(data.budgets)
            setCategories(data.categories)
            setIsDirty(false)
            setLoadError(false)
        } catch (error) {
            console.error(error)
            setLoadError(true)
            showNotification(
                "Không thể tải ngân sách",
                getErrorMessage(error, "Vui lòng thử lại."),
                "error"
            )
        } finally {
            setIsLoading(false)
        }
    }

    const updateMonth = (nextMonth) => {
        if (!nextMonth || nextMonth === month) return

        if (isDirty) {
            showConfirm(
                "Bỏ thay đổi chưa lưu?",
                "Các chỉnh sửa của tháng này sẽ bị mất nếu chuyển sang tháng khác.",
                () => {
                    setIsLoading(true)
                    setMonth(nextMonth)
                }
            )
            return
        }

        setIsLoading(true)
        setMonth(nextMonth)
    }

    const addBudget = () => {
        const category = categories.find((item) => String(item.id) === selectedCategoryId)
        const amount = Number(newAmount)
        if (!category || !Number.isFinite(amount) || amount <= 0) {
            showNotification("Thông tin chưa hợp lệ", "Chọn danh mục và nhập ngân sách lớn hơn 0.", "error")
            return
        }

        setBudgets((current) => [...current, {
            category_id: category.id,
            category,
            amount: String(amount),
            spent: 0,
            remaining: amount,
        }])
        setSelectedCategoryId("")
        setNewAmount("")
        setIsDirty(true)
    }

    const updateBudgetAmount = (categoryId, amount) => {
        setBudgets((current) => current.map((item) => (
            String(item.category_id) === String(categoryId)
                ? { ...item, amount }
                : item
        )))
        setIsDirty(true)
    }

    const removeBudget = (categoryId) => {
        setBudgets((current) => current.filter(
            (item) => String(item.category_id) !== String(categoryId)
        ))
        setIsDirty(true)
    }

    const saveBudgets = async () => {
        const hasInvalidAmount = budgets.some((item) => (
            !Number.isFinite(Number(item.amount)) || Number(item.amount) <= 0
        ))
        if (hasInvalidAmount) {
            showNotification("Ngân sách chưa hợp lệ", "Mỗi danh mục cần có ngân sách lớn hơn 0.", "error")
            return
        }

        showLoading()
        try {
            const response = await apiService.put("budget", {
                month,
                items: budgets.map((item) => ({
                    category_id: item.category_id,
                    amount: Number(item.amount),
                })),
            })
            setBudgets(budgetItemsFromResponse(response))
            setIsDirty(false)
            showNotification("Đã lưu ngân sách", `Ngân sách tháng ${month} đã được cập nhật.`, "success")
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể lưu ngân sách",
                getErrorMessage(error, "Vui lòng thử lại."),
                "error"
            )
        } finally {
            hideLoading()
        }
    }

    const copyPreviousMonth = async () => {
        showLoading()
        try {
            const response = await apiService.post("budget/copy-previous", { month })
            setBudgets(budgetItemsFromResponse(response))
            setIsDirty(false)
            showNotification(
                "Đã sao chép ngân sách",
                `Ngân sách tháng ${response.data.data.copied_from} đã được thay vào tháng ${month}.`,
                "success"
            )
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể sao chép ngân sách",
                getErrorMessage(error, "Vui lòng thử lại."),
                "error"
            )
        } finally {
            hideLoading()
        }
    }

    const clearMonth = async () => {
        showLoading()
        try {
            await apiService.delete(`budget?month=${encodeURIComponent(month)}`)
            setBudgets([])
            setIsDirty(false)
            showNotification("Đã xóa ngân sách tháng", `Đã xóa ngân sách tháng ${month}.`, "success")
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể xóa ngân sách",
                getErrorMessage(error, "Vui lòng thử lại."),
                "error"
            )
        } finally {
            hideLoading()
        }
    }

    const confirmCopy = () => {
        showConfirm(
            "Thay ngân sách bằng tháng trước?",
            "Danh sách ngân sách hiện tại sẽ được thay hoàn toàn bằng ngân sách tháng trước.",
            () => void copyPreviousMonth()
        )
    }

    const confirmClear = () => {
        showConfirm(
            "Xóa toàn bộ ngân sách tháng này?",
            "Thao tác này sẽ xóa các ngân sách đã lưu trong tháng và không thể hoàn tác.",
            () => void clearMonth()
        )
    }

    const reloadMonth = () => {
        if (isDirty) {
            showConfirm(
                "Bỏ thay đổi chưa lưu?",
                "Tải lại sẽ xóa các chỉnh sửa chưa lưu của tháng này.",
                () => void loadMonth(month)
            )
            return
        }

        void loadMonth(month)
    }

    return (
        <div className="app-page">
            <header className="app-page-header">
                <div>
                    <h1 className="app-page-title flex items-center gap-2">
                        <PiggyBank aria-hidden="true" className="size-6 text-primary" />
                        {bi("Ngân sách hàng tháng", "Monthly budget")}
                    </h1>
                    <p className="app-page-description">{bi("Đặt hạn mức chi tiêu cho từng danh mục và theo dõi số tiền đã sử dụng.", "Set spending limits for each category and track usage.")}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor="budget-month">{bi("Tháng ngân sách", "Budget month")}</label>
                    <div className="flex items-center gap-2 rounded-md border border-input bg-background px-3">
                        <CalendarDays aria-hidden="true" className="size-4 text-muted-foreground" />
                        <input
                            id="budget-month"
                            type="month"
                            className="h-9 bg-transparent text-sm outline-none"
                            value={month}
                            onChange={(event) => updateMonth(event.target.value)}
                        />
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        className="rounded"
                        disabled={isLoading}
                        onClick={reloadMonth}
                    >
                        <RefreshCw aria-hidden="true" />
                        {bi("Tải lại", "Refresh")}
                    </Button>
                </div>
            </header>

            <section className="grid gap-3 sm:grid-cols-3" aria-label="Tổng quan ngân sách">
                <div className="app-panel p-4">
                    <p className="text-sm text-muted-foreground">{bi("Tổng ngân sách", "Total budget")}</p>
                    <p className="mt-1 text-2xl font-semibold">{formatMoney(totals.total_budget)} đ</p>
                </div>
                <div className="app-panel p-4">
                    <p className="text-sm text-muted-foreground">{bi("Đã chi trong các danh mục có ngân sách", "Spent in budgeted categories")}</p>
                    <p className="mt-1 text-2xl font-semibold">{formatMoney(totals.total_spent)} đ</p>
                </div>
                <div className="app-panel p-4">
                    <p className="text-sm text-muted-foreground">{bi("Còn lại", "Remaining")}</p>
                    <p className={`mt-1 text-2xl font-semibold ${
                        totals.total_remaining < 0 ? "text-rose-700 dark:text-rose-300" : ""
                    }`}
                    >
                        {formatMoney(totals.total_remaining)} đ
                    </p>
                </div>
            </section>

            <section className="app-panel space-y-3 p-4">
                <h2 className="font-semibold">{bi("Thêm ngân sách theo danh mục", "Add category budget")}</h2>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <label className="sr-only" htmlFor="budget-category">Danh mục chi tiêu</label>
                    <select
                        id="budget-category"
                        className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm"
                        value={selectedCategoryId}
                        onChange={(event) => setSelectedCategoryId(event.target.value)}
                        disabled={availableCategories.length === 0 || isLoading || loadError}
                    >
                        <option value="">Chọn danh mục chi tiêu</option>
                        {availableCategories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {"\u00a0\u00a0".repeat(category.depth ?? 0)}{category.name}
                            </option>
                        ))}
                    </select>
                    <label className="sr-only" htmlFor="budget-new-amount">Số tiền ngân sách</label>
                    <NumericFormat
                        id="budget-new-amount"
                        customInput={Input}
                        value={newAmount}
                        thousandSeparator=","
                        decimalScale={0}
                        allowNegative={false}
                        onValueChange={(values) => setNewAmount(values.value)}
                        placeholder="Số tiền (VNĐ)"
                        className="h-9 sm:w-56"
                    />
                    <Button
                        type="button"
                        className="rounded"
                        disabled={availableCategories.length === 0 || isLoading || loadError}
                        onClick={addBudget}
                    >
                        <Plus aria-hidden="true" />
                        {bi("Thêm danh mục", "Add category")}
                    </Button>
                </div>
                {availableCategories.length === 0 && !isLoading && !loadError && (
                    <p className="text-sm text-muted-foreground">
                        Tất cả danh mục chi tiêu đã có ngân sách trong tháng này.
                    </p>
                )}
            </section>

            <div className="flex flex-wrap gap-2">
                <Button
                    type="button"
                    className="rounded"
                    disabled={isLoading || loadError || !isDirty}
                    onClick={() => void saveBudgets()}
                >
                    <Save aria-hidden="true" />
                    {bi("Lưu ngân sách", "Save budget")}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    className="rounded"
                    disabled={isLoading || loadError}
                    onClick={confirmCopy}
                >
                    <Copy aria-hidden="true" />
                    {bi("Sao chép tháng trước", "Copy previous month")}
                </Button>
                <Button
                    type="button"
                    variant="destructive"
                    className="rounded"
                    disabled={isLoading || loadError || budgets.length === 0}
                    onClick={confirmClear}
                >
                    <Trash2 aria-hidden="true" />
                    {bi("Xóa ngân sách tháng này", "Delete this month's budget")}
                </Button>
            </div>

            {isLoading ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
                    Đang tải ngân sách...
                </div>
            ) : loadError ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center">
                    <p className="font-medium">Không thể tải dữ liệu ngân sách</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Hãy đăng nhập hoặc kiểm tra kết nối, sau đó tải lại.
                    </p>
                </div>
            ) : budgets.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center">
                    <Tags aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
                    <p className="mt-2 font-medium">Tháng này chưa có ngân sách</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Thêm từng danh mục hoặc sao chép danh sách của tháng trước.
                    </p>
                </div>
            ) : (
                <>
                <div className="space-y-3 md:hidden">
                    {budgets.map((item) => {
                        const category = categories.find(
                            (entry) => String(entry.id) === String(item.category_id)
                        ) ?? item.category
                        const iconName = category?.icon
                        const remaining = Number(item.amount) - Number(item.spent ?? 0)

                        return (
                            <article key={item.category_id} className="app-panel min-w-0 space-y-3 p-3">
                                <div className="flex min-w-0 items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-2">
                                        {category?.depth > 0 && (
                                            <CornerDownRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                                        )}
                                        {iconNames.includes(iconName)
                                            ? <DynamicIcon name={iconName} aria-hidden="true" className="size-4 shrink-0" />
                                            : <Tags aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
                                        <span className="min-w-0 break-words font-medium">{category?.name ?? "Danh mục không tồn tại"}</span>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="shrink-0 rounded text-rose-700 hover:text-rose-800 dark:text-rose-300"
                                        aria-label={`Bỏ ngân sách ${category?.name ?? ""}`}
                                        onClick={() => removeBudget(item.category_id)}
                                    >
                                        <Trash2 aria-hidden="true" />
                                        Bỏ
                                    </Button>
                                </div>
                                <label className="block space-y-1 text-sm">
                                    <span className="text-xs text-muted-foreground">Ngân sách</span>
                                    <NumericFormat
                                        customInput={Input}
                                        value={item.amount}
                                        thousandSeparator=","
                                        decimalScale={0}
                                        allowNegative={false}
                                        onValueChange={(values) => updateBudgetAmount(item.category_id, values.value)}
                                        aria-label={`Ngân sách ${category?.name ?? ""}`}
                                        className="h-9 w-full"
                                    />
                                </label>
                                <div className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Đã chi</p>
                                        <p className="mt-1 font-medium tabular-nums">{formatMoney(item.spent)} đ</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Còn lại</p>
                                        <p className={`mt-1 font-medium tabular-nums ${remaining < 0 ? "text-rose-700 dark:text-rose-300" : ""}`}>
                                            {formatMoney(remaining)} đ
                                        </p>
                                    </div>
                                </div>
                            </article>
                        )
                    })}
                </div>
                <div className="app-panel hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[720px] text-sm">
                        <thead className="border-b border-border bg-muted/50 text-left">
                            <tr>
                                <th className="px-4 py-3 font-medium">{bi("Danh mục", "Category")}</th>
                                <th className="px-4 py-3 font-medium">{bi("Ngân sách", "Budget")}</th>
                                <th className="px-4 py-3 font-medium">{bi("Đã chi", "Spent")}</th>
                                <th className="px-4 py-3 font-medium">{bi("Còn lại", "Remaining")}</th>
                                <th className="px-4 py-3 text-right font-medium">{bi("Thao tác", "Actions")}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {budgets.map((item) => {
                                const category = categories.find(
                                    (entry) => String(entry.id) === String(item.category_id)
                                ) ?? item.category
                                const iconName = category?.icon
                                const remaining = Number(item.amount) - Number(item.spent ?? 0)

                                return (
                                    <tr key={item.category_id}>
                                        <td className="px-4 py-3">
                                            <div
                                                className="flex items-center gap-2"
                                                style={{ paddingLeft: `${(category?.depth ?? 0) * 1.25}rem` }}
                                            >
                                                {category?.depth > 0 && (
                                                    <CornerDownRight
                                                        aria-hidden="true"
                                                        className="size-4 shrink-0 text-muted-foreground"
                                                    />
                                                )}
                                                {iconNames.includes(iconName)
                                                    ? <DynamicIcon name={iconName} aria-hidden="true" className="size-4 shrink-0" />
                                                    : <Tags aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
                                                <span>{category?.name ?? "Danh mục không tồn tại"}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <NumericFormat
                                                customInput={Input}
                                                value={item.amount}
                                                thousandSeparator=","
                                                decimalScale={0}
                                                allowNegative={false}
                                                onValueChange={(values) => updateBudgetAmount(
                                                    item.category_id,
                                                    values.value
                                                )}
                                                aria-label={`Ngân sách ${category?.name ?? ""}`}
                                                className="h-9 w-40"
                                            />
                                        </td>
                                        <td className="px-4 py-3">{formatMoney(item.spent)} đ</td>
                                        <td className={`px-4 py-3 font-medium ${
                                            remaining < 0 ? "text-rose-700 dark:text-rose-300" : ""
                                        }`}
                                        >
                                            {formatMoney(remaining)} đ
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="rounded text-rose-700 hover:text-rose-800 dark:text-rose-300"
                                                aria-label={`Bỏ ngân sách ${category?.name ?? ""}`}
                                                onClick={() => removeBudget(item.category_id)}
                                            >
                                                <Trash2 aria-hidden="true" />
                                                {bi("Bỏ", "Remove")}
                                            </Button>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
                </>
            )}
        </div>
    )
}
