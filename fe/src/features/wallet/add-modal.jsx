import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { useGlobalContext } from "@/providers/globalContext"
import apiService from "@/services/common"
import { getStoredAuthUser } from "@/utils/auth"
import { getWalletIconFileName } from "@/utils/walletIcons"
import { bi } from "@/lib/bilingual"
import { NumericFormat } from "react-number-format"

const walletIcons = Object.entries(
    import.meta.glob("../../assets/icon/{*.png,*.jpg,*.jpeg,*.webp,*.svg}", {
        eager: true,
        query: "?url",
        import: "default",
    })
)
    .map(([path, src]) => {
        const fileName = path.slice(path.lastIndexOf("/") + 1)

        return {
            fileName,
            name: fileName.replace(/\.[^.]+$/, ""),
            src,
        }
    })
    .sort((first, second) => first.name.localeCompare(second.name))

const defaultIcon = walletIcons.find((icon) => icon.name === "wallet") ?? walletIcons[0]

const walletSchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Vui lòng nhập tên ví.")
        .max(255, "Tên ví không được vượt quá 255 ký tự."),
    amount: z.string()
        .trim()
        .min(1, "Vui lòng nhập số tiền ban đầu.")
        .regex(/^\d+$/, "Số tiền phải là số nguyên không âm.")
        .transform(Number)
        .refine(Number.isSafeInteger, "Số tiền vượt quá giới hạn cho phép."),
    wallet_type: z.enum(["cash", "bank", "credit_card"]),
    credit_limit: z.string()
        .trim()
        .refine((value) => value === "" || /^\d+$/.test(value), "Hạn mức phải là số nguyên không âm.")
        .transform((value) => value === "" ? null : Number(value))
        .refine(
            (value) => value === null || (Number.isSafeInteger(value) && value <= 9999999999999),
            "Hạn mức vượt quá giới hạn cho phép."
        ),
    remind: z.boolean(),
    due: z.string(),
    lead: z.string(),
    expected: z.string(),
    include_in_total: z.boolean(),
    icon: z.string()
        .min(1, "Vui lòng chọn biểu tượng ví.")
        .refine(
            (iconName) => walletIcons.some((icon) => icon.fileName === iconName),
            "Biểu tượng ví không hợp lệ."
        ),
}).superRefine((values, context) => {
    if (values.wallet_type === "credit_card" && values.remind) {
        const error = (key, message) => context.addIssue({ code: "custom", path: [key], message })
        if (!values.due) error("due", "Chọn hạn trả tiếp theo.")
        if (!/^\d+$/.test(values.lead) || Number(values.lead) > 365) error("lead", "Nhập từ 0 đến 365 ngày.")
        if (!/^\d{0,12}$/.test(values.expected)) error("expected", "Nhập tối đa 12 chữ số.")
    }
    if (values.wallet_type === "credit_card" && (!values.credit_limit || values.credit_limit <= 0)) {
        context.addIssue({
            code: "custom",
            path: ["credit_limit"],
            message: "Hạn mức thẻ tín dụng phải lớn hơn 0.",
        })
    }
})

export default function WalletModal({ wallet, onSaved }) {
    const current = wallet?.card_reminder
    const isEditing = Boolean(wallet?.id)
    const { closeModal, hideLoading, showLoading, showNotification } = useGlobalContext()
    const {
        register,
        control,
        handleSubmit,
        formState: { errors, isSubmitting, dirtyFields },
    } = useForm({
        resolver: zodResolver(walletSchema),
        defaultValues: {
            name: wallet?.name ?? "",
            amount: wallet?.initial_amount == null
                ? wallet?.amount == null ? "" : String(wallet.amount)
                : String(wallet.initial_amount),
            wallet_type: wallet?.wallet_type ?? "cash",
            credit_limit: wallet?.credit_limit == null ? "" : String(wallet.credit_limit),
            remind: Boolean(current),
            due: current?.due ?? "",
            lead: String(current?.lead ?? 3),
            expected: current?.amount ? String(current.amount) : "",
            include_in_total: Number(wallet?.include_in_total ?? 1) === 1,
            icon: getWalletIconFileName(wallet?.icon) ?? wallet?.icon ?? defaultIcon?.fileName ?? "",
        },
    })
    const walletType = useWatch({ control, name: "wallet_type" })

    const enabled = useWatch({ control, name: "remind" })
    const reminding = walletType === "credit_card" && enabled

    const submitWallet = async (values) => {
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

        const { amount, remind, due, lead, expected, ...walletValues } = values
        const payload = {
            ...walletValues,
            ...(
                !isEditing
                    ? { amount }
                    : dirtyFields.amount
                        ? { amount: amount + Number(wallet.transfer_net_amount ?? 0) }
                        : {}
            ),
            credit_limit: values.wallet_type === "credit_card" ? values.credit_limit : null,
        }

        if (values.wallet_type === "credit_card" && remind) {
            if (!current || current.due !== due || current.lead !== Number(lead) || current.amount !== Number(expected)) {
                payload.card_reminder = { due, lead: Number(lead), amount: Number(expected) }
            }
        } else if (current) {
            payload.card_reminder = null
        }

        showLoading()
        try {
            if (isEditing) {
                await apiService.put(`wallet/${wallet.id}`, payload)
            } else {
                await apiService.post("wallet", {
                    ...payload,
                    user_id: userId,
                })
            }

            window.dispatchEvent(new Event("finance:notifications-refresh"))
            closeModal()
            showNotification(
                "Thành công",
                isEditing ? "Đã cập nhật ví." : "Đã thêm ví mới.",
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
                ?? `Không thể ${isEditing ? "cập nhật" : "thêm"} ví. Vui lòng thử lại.`

            showNotification(`${isEditing ? "Cập nhật" : "Thêm"} ví thất bại`, message, "error")
        } finally {
            hideLoading()
        }
    }

    return (
        <form noValidate onSubmit={handleSubmit(submitWallet)}>
            <FieldGroup className="max-w-sm">
                <Field>
                    <FieldLabel htmlFor="wallet-name">Tên ví</FieldLabel>
                    <InputGroup className="rounded-lg focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
                        <InputGroupInput
                            id="wallet-name"
                            placeholder="Nhập tên ví"
                            aria-invalid={Boolean(errors.name)}
                            {...register("name")}
                        />
                    </InputGroup>
                    <FieldError errors={[errors.name]} />
                </Field>
                <Field>
                    <FieldLabel htmlFor="wallet-amount">Số tiền ban đầu</FieldLabel>
                    <InputGroup className="rounded-lg focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
                        <Controller
                            name="amount"
                            control={control}
                            render={({ field }) => (
                                <NumericFormat
                                    id="wallet-amount"
                                    customInput={InputGroupInput}
                                    value={field.value ?? ""}
                                    thousandSeparator=","
                                    decimalScale={0}
                                    allowNegative={false}
                                    onValueChange={(values) => field.onChange(values.value)}
                                    onBlur={field.onBlur}
                                    placeholder="Nhập số tiền ban đầu"
                                    aria-invalid={Boolean(errors.amount)}
                                />
                            )}
                        />
                        <InputGroupAddon align="inline-end">
                            <InputGroupText>VNĐ</InputGroupText>
                        </InputGroupAddon>
                    </InputGroup>
                    <FieldError errors={[errors.amount]} />
                </Field>
                <Field>
                    <FieldLabel htmlFor="wallet-type">Loại ví</FieldLabel>
                    <select
                        id="wallet-type"
                        className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                        aria-invalid={Boolean(errors.wallet_type)}
                        {...register("wallet_type")}
                    >
                        <option value="cash">Tiền mặt</option>
                        <option value="bank">Ngân hàng</option>
                        <option value="credit_card">Thẻ tín dụng</option>
                    </select>
                    <FieldError errors={[errors.wallet_type]} />
                </Field>
                {walletType === "credit_card" && (
                    <Field>
                        <FieldLabel htmlFor="wallet-credit-limit">Hạn mức thẻ tín dụng</FieldLabel>
                        <InputGroup className="rounded-lg focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
                            <Controller
                                name="credit_limit"
                                control={control}
                                render={({ field }) => (
                                    <NumericFormat
                                        id="wallet-credit-limit"
                                        customInput={InputGroupInput}
                                        value={field.value ?? ""}
                                        thousandSeparator=","
                                        decimalScale={0}
                                        allowNegative={false}
                                        onValueChange={(values) => field.onChange(values.value)}
                                        onBlur={field.onBlur}
                                        placeholder="Nhập hạn mức thẻ"
                                        aria-invalid={Boolean(errors.credit_limit)}
                                    />
                                )}
                            />
                            <InputGroupAddon align="inline-end">
                                <InputGroupText>VNĐ</InputGroupText>
                            </InputGroupAddon>
                        </InputGroup>
                        <FieldError errors={[errors.credit_limit]} />
                    </Field>
                )}
                {walletType === "credit_card" && <section className="space-y-3 rounded-xl border p-3">
                    <div className="flex items-center gap-2">
                        <Controller name="remind" control={control} render={({ field }) => (
                            <Checkbox id="card-remind" checked={field.value}
                                onCheckedChange={checked => field.onChange(checked === true)} />
                        )} />
                        <Label htmlFor="card-remind">Nhắc trả thẻ hằng tháng</Label>
                    </div>
                    {reminding && <>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field>
                                <FieldLabel htmlFor="card-due">Hạn trả tiếp theo</FieldLabel>
                                <input className="h-10 rounded-lg border bg-background px-2" id="card-due"
                                    type="date" {...register("due")} />
                                <FieldError errors={[errors.due]} />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="card-lead">Nhắc trước (ngày)</FieldLabel>
                                <input className="h-10 rounded-lg border bg-background px-2" id="card-lead"
                                    type="number" min="0" max="365" {...register("lead")} />
                                <FieldError errors={[errors.lead]} />
                            </Field>
                        </div>
                        <Field>
                            <FieldLabel htmlFor="card-expected">Số tiền dự kiến (đ, tùy chọn)</FieldLabel>
                            <Controller name="expected" control={control} render={({ field }) => (
                                <NumericFormat id="card-expected" className="h-10 rounded-lg border bg-background px-2"
                                    value={field.value} thousandSeparator="," decimalScale={0} allowNegative={false}
                                    onValueChange={value => field.onChange(value.value)} />
                            )} />
                            <FieldError errors={[errors.expected]} />
                        </Field>
                        <p className="text-sm text-muted-foreground">Đặt 0 để nhắc đúng hạn. Xác nhận đã đóng trong Lịch thanh toán.</p>
                    </>}
                </section>}
                {current && !reminding && <p className="text-sm text-destructive">Lưu ví sẽ xóa lịch nhắc trả thẻ này.</p>}
                <Field orientation="horizontal" className="items-center">
                    <Controller
                        name="include_in_total"
                        control={control}
                        render={({ field }) => (
                            <Checkbox
                                id="include-in-total"
                                checked={field.value}
                                onBlur={field.onBlur}
                                onCheckedChange={(checked) => field.onChange(checked === true)}
                            />
                        )}
                    />
                    <Label htmlFor="include-in-total">Tính vào tổng tài sản</Label>
                </Field>
                <Field>
                    <FieldLabel>Biểu tượng ví</FieldLabel>
                    <Controller
                        name="icon"
                        control={control}
                        render={({ field }) => (
                            <div className="grid grid-cols-5 gap-2" role="group" aria-label="Chọn biểu tượng ví">
                                {walletIcons.map((icon) => (
                                    <Button
                                        key={icon.fileName}
                                        type="button"
                                        variant="outline"
                                        aria-pressed={field.value === icon.fileName}
                                        aria-label={`Chọn biểu tượng ${icon.name}`}
                                        className={`aspect-square h-auto w-full cursor-pointer rounded p-1.5 ${
                                            field.value === icon.fileName
                                                ? "border-primary bg-primary/10 text-primary"
                                                : "border-border hover:bg-muted"
                                        }`}
                                        onClick={() => field.onChange(icon.fileName)}
                                        onBlur={field.onBlur}
                                    >
                                        <img src={icon.src} alt="" className="size-7 object-contain" />
                                    </Button>
                                ))}
                            </div>
                        )}
                    />
                    <FieldError errors={[errors.icon]} />
                </Field>
                <Button
                    type="submit"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? bi("Đang lưu...", "Saving...") : isEditing ? bi("Cập nhật", "Update") : bi("Lưu", "Save")}
                </Button>
            </FieldGroup>
        </form>
    )
}
