import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { useGlobalContext } from "@/providers/globalProvider"
import apiService from "@/services/common"
import { getStoredAuthUser } from "@/utils/auth"
import { getWalletIconFileName } from "@/utils/walletIcons"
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
    include_in_total: z.boolean(),
    icon: z.string()
        .min(1, "Vui lòng chọn biểu tượng ví.")
        .refine(
            (iconName) => walletIcons.some((icon) => icon.fileName === iconName),
            "Biểu tượng ví không hợp lệ."
        ),
})

export default function WalletModal({ wallet, onSaved }) {
    const isEditing = Boolean(wallet?.id)
    const { closeModal, hideLoading, showLoading, showNotification } = useGlobalContext()
    const {
        register,
        control,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(walletSchema),
        defaultValues: {
            name: wallet?.name ?? "",
            amount: wallet?.amount === undefined ? "" : String(wallet.amount),
            wallet_type: wallet?.wallet_type ?? "cash",
            include_in_total: Number(wallet?.include_in_total ?? 1) === 1,
            icon: getWalletIconFileName(wallet?.icon) ?? wallet?.icon ?? defaultIcon?.fileName ?? "",
        },
    })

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

        showLoading()
        try {
            if (isEditing) {
                await apiService.put(`wallet/${wallet.id}`, values)
            } else {
                await apiService.post("wallet", {
                    ...values,
                    user_id: userId,
                })
            }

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
                    <InputGroup className="rounded focus-within:border-[#1a73e8] focus-within:ring-2 focus-within:ring-[#1a73e8]/20">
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
                    <InputGroup className="rounded focus-within:border-[#1a73e8] focus-within:ring-2 focus-within:ring-[#1a73e8]/20">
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
                        className="h-8 w-full rounded border border-input bg-background px-2.5 text-sm text-foreground focus-visible:border-[#1a73e8] focus-visible:ring-2 focus-visible:ring-[#1a73e8]/30"
                        aria-invalid={Boolean(errors.wallet_type)}
                        {...register("wallet_type")}
                    >
                        <option value="cash">Tiền mặt</option>
                        <option value="bank">Ngân hàng</option>
                        <option value="credit_card">Thẻ tín dụng</option>
                    </select>
                    <FieldError errors={[errors.wallet_type]} />
                </Field>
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
                                                ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200"
                                                : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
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
                    className="rounded bg-[#1a73e8] text-white hover:bg-[#1765cc]"
                >
                    {isSubmitting ? "Đang lưu..." : isEditing ? "Cập nhật" : "Lưu"}
                </Button>
            </FieldGroup>
        </form>
    )
}
