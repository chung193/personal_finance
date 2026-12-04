import { useState, useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { format } from "date-fns"
import { vi } from "date-fns/locale"
import { CalendarIcon, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Calendar } from "@/components/ui/calendar"
import { useGlobalContext } from "@/providers/globalProvider"
import apiService from "@/services/common"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { NumericFormat } from "react-number-format"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { getStoredAuthUser } from "@/utils/auth"

const transactionSchema = z.object({
    date: z.date(),
    amount: z.coerce.number().positive("Số tiền phải lớn hơn 0"),
    wallet_id: z.string().min(1, "Vui lòng chọn ví"),
    category_id: z.string().min(1, "Vui lòng chọn danh mục"),
    event_id: z.string(),
    note: z.string().trim().min(1, "Vui lòng nhập ghi chú").max(255, "Ghi chú không được vượt quá 255 ký tự"),
})

function getCategories() {
    return apiService.getNoAuth("category/all")
        .then(res => res.data.data)
}

function getEvents() {
    return apiService.getNoAuth("event/all")
        .then(res => res.data.data)
}

function getWallets() {
    return apiService.getNoAuth("wallet/all")
        .then(res => res.data.data)
}



export default function TransactionModal({ transaction, eventId, onSaved }) {
    const [categories, setCategories] = useState([])
    const [events, setEvents] = useState([])
    const [wallets, setWallets] = useState([])

    const isEditing = Boolean(transaction?.id)
    const { closeModal, setModalLoading, showNotification } = useGlobalContext()
    const {
        register,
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
                setWallets(walletsData)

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

    return (
        <form noValidate onSubmit={handleSubmit(submitTransaction)}>
            <FieldGroup className="max-w-xl">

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
                        render={({ field }) => (<NumericFormat
                            id="transaction-amount"
                            customInput={Input}
                            value={field.value ?? ""}
                            thousandSeparator=","
                            decimalScale={0}
                            allowNegative={false}
                            onValueChange={(values) => {
                                field.onChange(
                                    values.value === ""
                                        ? undefined
                                        : Number(values.value)
                                )
                            }}
                            onBlur={field.onBlur}
                            placeholder="Nhập số tiền"
                            className="h-8 w-full rounded border border-input bg-transparent px-2.5 text-sm focus-visible:border-[#1a73e8] focus-visible:ring-[#1a73e8]/30"
                            aria-invalid={Boolean(errors.amount)}
                        />
                        )}
                    />
                    <FieldError errors={[errors.amount]} />
                </Field>

                <Field>
                    <FieldLabel htmlFor="transaction-name">Ghi chú</FieldLabel>
                    <Textarea
                        className="h-20 w-full rounded border border-input bg-transparent px-2.5 py-1.5 text-sm focus-visible:border-[#1a73e8] focus-visible:ring-[#1a73e8]/30"
                        id="transaction-name"
                        placeholder="Nhập ghi chú"
                        aria-invalid={Boolean(errors.note)}
                        {...register("note")}
                    />
                    <FieldError errors={[errors.note]} />
                </Field>

                <Field>
                    <FieldLabel htmlFor="transaction-wallet">Ví</FieldLabel>
                    <Controller
                        name="wallet_id"
                        control={control}
                        render={({ field }) => (
                            <Select
                                value={field.value}
                                onValueChange={(value) => field.onChange(value ?? "")}
                                items={wallets.map((wallet) => ({
                                    label: wallet.name,
                                    value: String(wallet.id),
                                }))}
                            >
                                <SelectTrigger
                                    id="transaction-wallet"
                                    ref={field.ref}
                                    onBlur={field.onBlur}
                                    aria-invalid={Boolean(errors.wallet_id)}
                                    className="w-full rounded"
                                >
                                    <SelectValue placeholder="Chọn ví" />
                                </SelectTrigger>
                                <SelectContent className="rounded">
                                    <SelectGroup>
                                        <SelectLabel>Ví</SelectLabel>
                                        {wallets.map((wallet) => (
                                            <SelectItem key={wallet.id} value={String(wallet.id)}>
                                                {wallet.name}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    <FieldError errors={[errors.wallet_id]} />
                </Field>

                <Field>
                    <FieldLabel htmlFor="transaction-category">Danh mục</FieldLabel>
                    <Controller
                        name="category_id"
                        control={control}
                        render={({ field }) => (
                            <Select
                                value={field.value}
                                onValueChange={(value) => field.onChange(value ?? "")}
                                items={categories.map((category) => ({
                                    label: category.name,
                                    value: String(category.id),
                                }))}
                            >
                                <SelectTrigger
                                    id="transaction-category"
                                    ref={field.ref}
                                    onBlur={field.onBlur}
                                    aria-invalid={Boolean(errors.category_id)}
                                    className="w-full rounded"
                                >
                                    <SelectValue placeholder="Chọn danh mục" />
                                </SelectTrigger>
                                <SelectContent className="rounded">
                                    <SelectGroup>
                                        <SelectLabel>Danh mục</SelectLabel>
                                        {categories.map((category) => (
                                            <SelectItem key={category.id} value={String(category.id)}>
                                                {category.name}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        )}
                    />
                    <FieldError errors={[errors.category_id]} />
                </Field>

                <Field>
                    <FieldLabel htmlFor="transaction-event">Sự kiện</FieldLabel>
                    <Controller
                        name="event_id"
                        control={control}
                        render={({ field }) => (
                            <Select
                                value={field.value}
                                onValueChange={(value) => field.onChange(value ?? "")}
                                items={events.map((event) => ({
                                    label: event.name,
                                    value: String(event.id),
                                }))}
                            >
                                <SelectTrigger
                                    id="transaction-event"
                                    ref={field.ref}
                                    onBlur={field.onBlur}
                                    className="w-full rounded"
                                >
                                    <SelectValue placeholder="Chọn sự kiện (không bắt buộc)" />
                                </SelectTrigger>
                                <SelectContent className="rounded">
                                    <SelectGroup>
                                        <SelectLabel>Sự kiện</SelectLabel>
                                        {events.map((event) => (
                                            <SelectItem key={event.id} value={String(event.id)}>
                                                {event.name}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        )}
                    />
                </Field>

                <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded bg-[#1a73e8] text-white hover:bg-[#1765cc]"
                >
                    {isSubmitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                    {isSubmitting ? "Đang lưu..." : isEditing ? "Cập nhật" : "Lưu"}
                </Button>
            </FieldGroup>
        </form>
    )
}
