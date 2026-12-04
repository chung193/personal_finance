import { useEffect, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { format } from "date-fns"
import { vi } from "date-fns/locale"
import { CalendarIcon, LoaderCircle } from "lucide-react"
import { NumericFormat } from "react-number-format"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useGlobalContext } from "@/providers/globalProvider"
import apiService from "@/services/common"
import { getStoredAuthUser } from "@/utils/auth"

const transferSchema = z.object({
    date: z.date(),
    amount: z.coerce.number().int().positive("Số tiền phải lớn hơn 0"),
    from_wallet_id: z.string().min(1, "Vui lòng chọn ví nguồn"),
    to_wallet_id: z.string().min(1, "Vui lòng chọn ví nhận"),
    note: z.string().trim().max(255, "Ghi chú không được vượt quá 255 ký tự"),
}).refine((values) => values.from_wallet_id !== values.to_wallet_id, {
    message: "Ví nhận phải khác ví nguồn",
    path: ["to_wallet_id"],
})

function getWallets() {
    return apiService.getNoAuth("wallet/all").then((response) => response.data.data)
}

function WalletField({ id, label, name, control, wallets, error, placeholder }) {
    return (
        <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Controller
                name={name}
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
                            id={id}
                            ref={field.ref}
                            onBlur={field.onBlur}
                            aria-invalid={Boolean(error)}
                            className="w-full rounded"
                        >
                            <SelectValue placeholder={placeholder} />
                        </SelectTrigger>
                        <SelectContent className="rounded">
                            <SelectGroup>
                                <SelectLabel>{label}</SelectLabel>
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
            <FieldError errors={[error]} />
        </Field>
    )
}

export default function TransferModal({ transaction, onSaved }) {
    const [wallets, setWallets] = useState([])
    const isEditing = Boolean(transaction?.transfer_group_id)
    const { closeModal, setModalLoading, showNotification } = useGlobalContext()
    const {
        control,
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(transferSchema),
        defaultValues: {
            date: transaction?.date ? new Date(transaction.date) : new Date(),
            amount: transaction?.amount == null ? undefined : Number(transaction.amount),
            from_wallet_id: transaction
                ? String(transaction.transfer_direction === "out" ? transaction.wallet_id : transaction.related_wallet_id)
                : "",
            to_wallet_id: transaction
                ? String(transaction.transfer_direction === "out" ? transaction.related_wallet_id : transaction.wallet_id)
                : "",
            note: transaction?.note ?? "",
        },
    })

    useEffect(() => {
        let isActive = true

        getWallets()
            .then((walletData) => {
                if (isActive) setWallets(walletData)
            })
            .catch((error) => {
                if (!isActive) return

                console.error(error)
                showNotification("Không thể tải danh sách ví", "Vui lòng thử lại.", "error")
            })
            .finally(() => {
                if (isActive) setModalLoading(false)
            })

        return () => {
            isActive = false
        }
        // The modal loads once on mount; provider callbacks are recreated each render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const submitTransfer = async (values) => {
        let user
        try {
            user = getStoredAuthUser()
        } catch {
            showNotification("Phiên đăng nhập không hợp lệ", "Vui lòng đăng nhập lại rồi thử lại.", "error")
            return
        }

        if (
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
            from_wallet_id: Number(values.from_wallet_id),
            to_wallet_id: Number(values.to_wallet_id),
            note: values.note.trim() || "Chuyển tiền",
        }

        setModalLoading(true)
        try {
            if (isEditing) {
                await apiService.put(`transaction/transfer/${transaction.id}`, payload)
            } else {
                await apiService.post("transaction/transfer", payload)
            }

            closeModal()
            showNotification(
                "Thành công",
                isEditing ? "Đã cập nhật giao dịch chuyển tiền." : "Đã chuyển tiền giữa hai ví.",
                "success"
            )
            await onSaved?.()
        } catch (error) {
            const validationErrors = error.response?.data?.errors
            const validationMessage = validationErrors && typeof validationErrors === "object"
                ? Object.values(validationErrors).flat().find((message) => typeof message === "string")
                : undefined
            const message = validationMessage
                ?? error.response?.data?.message
                ?? "Không thể chuyển tiền. Vui lòng thử lại."

            showNotification("Chuyển tiền thất bại", message, "error")
        } finally {
            setModalLoading(false)
        }
    }

    return (
        <form noValidate onSubmit={handleSubmit(submitTransfer)}>
            <FieldGroup className="max-w-xl">
                <Field>
                    <FieldLabel htmlFor="transfer-date">Ngày giao dịch</FieldLabel>
                    <Controller
                        name="date"
                        control={control}
                        render={({ field }) => (
                            <Popover>
                                <PopoverTrigger
                                    render={
                                        <Button
                                            id="transfer-date"
                                            type="button"
                                            variant="outline"
                                            aria-label="Chọn ngày chuyển tiền"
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
                    <FieldLabel htmlFor="transfer-amount">Số tiền</FieldLabel>
                    <Controller
                        name="amount"
                        control={control}
                        render={({ field }) => (
                            <NumericFormat
                                id="transfer-amount"
                                customInput={Input}
                                value={field.value ?? ""}
                                thousandSeparator=","
                                decimalScale={0}
                                allowNegative={false}
                                onValueChange={(values) => {
                                    field.onChange(values.value === "" ? undefined : Number(values.value))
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

                <WalletField
                    id="transfer-from-wallet"
                    label="Ví nguồn"
                    name="from_wallet_id"
                    control={control}
                    wallets={wallets}
                    error={errors.from_wallet_id}
                    placeholder="Chọn ví cần chuyển"
                />
                <WalletField
                    id="transfer-to-wallet"
                    label="Ví nhận"
                    name="to_wallet_id"
                    control={control}
                    wallets={wallets}
                    error={errors.to_wallet_id}
                    placeholder="Chọn ví nhận tiền"
                />

                <Field>
                    <FieldLabel htmlFor="transfer-note">Ghi chú</FieldLabel>
                    <Textarea
                        id="transfer-note"
                        className="h-20 w-full rounded border border-input bg-transparent px-2.5 py-1.5 text-sm focus-visible:border-[#1a73e8] focus-visible:ring-[#1a73e8]/30"
                        placeholder="Nhập ghi chú (không bắt buộc)"
                        aria-invalid={Boolean(errors.note)}
                        {...register("note")}
                    />
                    <FieldError errors={[errors.note]} />
                </Field>

                <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded bg-[#1a73e8] text-white hover:bg-[#1765cc]"
                >
                    {isSubmitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                    {isSubmitting ? "Đang lưu..." : isEditing ? "Cập nhật chuyển tiền" : "Chuyển tiền"}
                </Button>
            </FieldGroup>
        </form>
    )
}
