import { useState, useEffect, useMemo } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { format } from "date-fns"
import { vi } from "date-fns/locale"
import { CalendarIcon, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Calendar } from "@/components/ui/calendar"
import { useGlobalContext } from "@/providers/globalContext"
import apiService from "@/services/common"
import { Textarea } from "@/components/ui/textarea"
import { orderCategoriesAsTree } from "@/features/category/category-tree"
import MoneyCalculatorInput from "./MoneyCalculatorInput"
import TransactionQuickEntry from "./TransactionQuickEntry"
import { CategoryField, EventField, WalletField } from "./TransactionSelectFields"
import {
    getCategories,
    getEvents,
    getWallets,
    transactionSchema,
} from "./add-modal-helpers"
import { bi } from "@/lib/bilingual"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { getStoredAuthUser } from "@/utils/auth"
import { formatMoney } from "@/utils/common"

export default function TransactionModal({ transaction, eventId, onSaved }) {
    const [categories, setCategories] = useState([])
    const [events, setEvents] = useState([])
    const [sharedError, setSharedError] = useState(false)
    const [wallets, setWallets] = useState([])
    const [quick, setQuick] = useState("")
    const [creating, setCreating] = useState(false)
    const [amountVersion, setAmountVersion] = useState(0)

    const isEditing = Boolean(transaction?.id)
    const { closeModal, setModalLoading, showConfirm, showNotification } = useGlobalContext()
    const {
        register,
        getValues,
        control,
        setValue,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(transactionSchema),
        defaultValues: {
            date: transaction?.date ? new Date(transaction.date) : new Date(),
            amount: transaction?.amount,
            wallet_id: transaction?.wallet_id == null ? "" : String(transaction.wallet_id),
            category_id: transaction?.category_id == null ? "" : String(transaction.category_id),
            event_id: transaction?.event_id == null
                ? eventId == null ? "" : String(eventId)
                : String(transaction.event_id),
            note: transaction?.note ?? "",
        },
    })
    const orderedCategories = useMemo(() => orderCategoriesAsTree(categories), [categories])
    const availableEvents = useMemo(() => events.filter((event) => !event.is_completed), [events])

    useEffect(() => {
        let isActive = true

        async function loadData() {
            try {
                const [categoriesData, eventsData, walletsData] = await Promise.all([
                    getCategories(),
                    getEvents(),
                    getWallets(),
                ])

                if (!isActive) return

                setCategories(categoriesData)
                setEvents(eventsData)
                setWallets(walletsData.wallets)
                setSharedError(walletsData.unavailable)

                if (
                    !isEditing &&
                    eventId != null &&
                    !eventsData.some((event) => String(event.id) === String(eventId) && !event.is_completed)
                ) {
                    setValue("event_id", "")
                }

                if (isEditing) {
                    setValue("date", new Date(transaction.date))
                }
            } catch (error) {
                if (!isActive) return

                console.error(error)
                showNotification("Không thể tải dữ liệu", "Vui lòng thử lại.", "error")
            } finally {
                if (isActive) setModalLoading(false)
            }
        }

        void loadData()

        return () => {
            isActive = false
        }
        // The modal loads once on mount; provider callbacks are recreated each render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const saveTransaction = async (values, userId) => {
        const payload = {
            date: format(values.date, "yyyy-MM-dd"),
            amount: values.amount,
            wallet_id: Number(values.wallet_id),
            category_id: Number(values.category_id),
            event_id: values.event_id ? Number(values.event_id) : null,
            note: values.note,
            name: values.note,
            ...(isEditing ? {} : { user_id: userId }),
        }

        setModalLoading(true)
        try {
            if (isEditing) {
                await apiService.put(`transaction/${transaction.id}`, payload)
            } else {
                await apiService.post("transaction", payload)
            }

            closeModal()
            showNotification(
                "Thành công",
                isEditing ? "Đã cập nhật giao dịch." : "Đã thêm giao dịch mới.",
                "success"
            )
            await onSaved?.()
        } catch (error) {
            const errors = error.response?.data?.errors
            const validationMessage = errors && typeof errors === "object"
                ? Object.values(errors).flat().find((message) => typeof message === "string")
                : undefined
            const message = validationMessage
                ?? error.response?.data?.message
                ?? `Không thể ${isEditing ? "cập nhật" : "thêm"} giao dịch. Vui lòng thử lại.`

            showNotification(`${isEditing ? "Cập nhật" : "Thêm"} giao dịch thất bại`, message, "error")
        } finally {
            setModalLoading(false)
        }
    }

    const submitTransaction = async (values) => {
        let user
        try {
            user = getStoredAuthUser()
        } catch {
            showNotification("Phiên đăng nhập không hợp lệ", "Vui lòng đăng nhập lại rồi thử lại.", "error")
            return
        }

        const userId = Number(user?.id)
        if (
            !Number.isSafeInteger(userId) ||
            userId <= 0 ||
            typeof user?.token !== "string" ||
            !user.token ||
            typeof user?.token_type !== "string" ||
            !user.token_type.trim()
        ) {
            showNotification("Chưa đăng nhập", "Vui lòng đăng nhập lại rồi thử lại.", "error")
            return
        }

        const selectedCategory = categories.find(
            (category) => String(category.id) === values.category_id
        )
        if (selectedCategory?.type !== "expense") {
            await saveTransaction(values, userId)
            return
        }

        const month = format(values.date, "yyyy-MM")
        try {
            const response = await apiService.get("budget", { month })
            const budget = (response.data.data.budgets ?? []).find(
                (item) => String(item.category_id) === values.category_id
            )
            if (!budget) {
                await saveTransaction(values, userId)
                return
            }

            let spentBefore = Number(budget.spent ?? 0)
            const originalCategoryId = transaction?.category_id ?? transaction?.category?.id
            const originalCategory = categories.find(
                (category) => String(category.id) === String(originalCategoryId)
            )
            const originalIsExpense = originalCategory?.type === "expense"
                || transaction?.category?.type === "expense"
            if (
                isEditing &&
                originalIsExpense &&
                String(originalCategoryId) === values.category_id &&
                String(transaction.date).slice(0, 7) === month
            ) {
                spentBefore = Math.max(0, spentBefore - Number(transaction.amount || 0))
            }

            const limit = Number(budget.amount)
            const spentAfter = spentBefore + Number(values.amount)
            if (spentAfter > limit) {
                const exceededBy = spentAfter - limit
                showConfirm(
                    "Khoản chi vượt ngân sách",
                    `Sau khi lưu, danh mục ${selectedCategory.name} sẽ chi ${formatMoney(spentAfter)} đ, vượt ngân sách ${formatMoney(exceededBy)} đ. Bạn vẫn muốn lưu giao dịch?`,
                    () => {
                        void saveTransaction(values, userId)
                    }
                )
                return
            }

            await saveTransaction(values, userId)
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể kiểm tra ngân sách",
                error.response?.data?.message ?? "Vui lòng thử lại trước khi lưu giao dịch.",
                "error"
            )
        }
    }

    return (
        <form noValidate onSubmit={handleSubmit(submitTransaction)}>
            <FieldGroup className="max-w-xl">
                {sharedError && <p role="alert">Chưa tải được ví chung. Mở lại mẫu để thử lại.</p>}
                {!isEditing && (
                    <TransactionQuickEntry
                        quick={quick}
                        onQuickChange={setQuick}
                        categories={categories}
                        onCategoryCreated={(category) => setCategories(previous => [...previous, category])}
                        wallets={wallets}
                        setValue={setValue}
                        getValues={getValues}
                        setAmountVersion={setAmountVersion}
                        creating={creating}
                        onCreatingChange={setCreating}
                    />
                )}

                <Field>
                    <FieldLabel htmlFor="transaction-date">Ngày giao dịch</FieldLabel>
                    <Controller
                        name="date"
                        control={control}
                        render={({ field }) => (
                            <Popover>
                                <PopoverTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="outline"
                                            aria-label="Chọn ngày giao dịch"
                                            aria-invalid={Boolean(errors.date)}
                                            className="w-full justify-start rounded text-left font-normal"
                                            onBlur={field.onBlur}
                                        />
                                    }
                                >
                                    <CalendarIcon aria-hidden="true" />
                                    {field.value
                                        ? format(field.value, "PPP", { locale: vi })
                                        : <span>Chọn ngày</span>}
                                </PopoverTrigger>
                                <PopoverContent className="w-auto rounded p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        locale={vi}
                                        selected={field.value}
                                        onSelect={field.onChange}
                                    />
                                </PopoverContent>
                            </Popover>
                        )}
                    />
                    <FieldError errors={[errors.date]} />
                </Field>

                <Field>
                    <FieldLabel htmlFor="transaction-amount">Số tiền</FieldLabel>
                    <Controller
                        name="amount"
                        control={control}
                        render={({ field }) => (
                            <MoneyCalculatorInput
                                key={amountVersion} id="transaction-amount"
                                value={field.value}
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                                placeholder="Ví dụ: 150000 + 25000"
                                aria-invalid={Boolean(errors.amount)}
                            />
                        )}
                    />
                    <FieldError errors={[errors.amount]} />
                </Field>

                <Field>
                    <FieldLabel htmlFor="transaction-name">Ghi chú</FieldLabel>
                    <Textarea
                        className="h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                        id="transaction-name"
                        placeholder="Nhập ghi chú"
                        aria-invalid={Boolean(errors.note)}
                        {...register("note")}
                    />
                    <FieldError errors={[errors.note]} />
                </Field>

                <WalletField control={control} errors={errors} wallets={wallets} />

                <CategoryField control={control} errors={errors} orderedCategories={orderedCategories} />

                <EventField control={control} events={events} availableEvents={availableEvents} />

                <Button
                    type="submit"
                    disabled={isSubmitting || creating || Boolean(quick.trim())}
                >
                    {isSubmitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                    {isSubmitting ? bi("Đang lưu...", "Saving...") : isEditing ? bi("Cập nhật", "Update") : bi("Lưu", "Save")}
                </Button>
            </FieldGroup>
        </form>
    )
}
