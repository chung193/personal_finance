import {defaultIcon,walletSchema} from "./walletForm"
import WalletIconField from "./WalletIconField"
import CardFields from "./CardFields"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { useGlobalContext } from "@/providers/globalContext"
import apiService from "@/services/common"
import { getStoredAuthUser } from "@/utils/auth"
import { getWalletIconFileName } from "@/utils/walletIcons"
import { useState } from "react"
import { bi } from "@/lib/bilingual"
import { NumericFormat } from "react-number-format"

export default function WalletModal({ wallet, onSaved }) {
    const [processing, setProcessing] = useState(false)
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
                {walletType === "credit_card" && <CardFields control={control} errors={errors} register={register} reminding={reminding}/>}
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
                <WalletIconField control={control} errors={errors} processing={processing} setProcessing={setProcessing}/>
                <Button
                    type="submit"
                    disabled={isSubmitting || processing}
                >
                    {isSubmitting ? bi("Đang lưu...", "Saving...") : isEditing ? bi("Cập nhật", "Update") : bi("Lưu", "Save")}
                </Button>
            </FieldGroup>
        </form>
    )
}
