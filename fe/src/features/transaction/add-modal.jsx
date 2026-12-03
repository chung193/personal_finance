import { useMemo, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { DynamicIcon, iconNames } from "lucide-react/dynamic"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useGlobalContext } from "@/providers/globalProvider"
import apiService from "@/services/common"

const iconOptions = [...iconNames].sort((first, second) => first.localeCompare(second))
const transactionSchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Vui lòng nhập tên danh mục.")
        .max(255, "Tên danh mục không được vượt quá 255 ký tự."),
    type: z.enum(["expense", "income"]),
    parent_id: z.string()
        .refine((value) => value === "" || /^[1-9]\d*$/.test(value), "Danh mục cha không hợp lệ."),
    icon: z.string().trim().min(1, "Vui lòng chọn biểu tượng."),
})

const ICONS_PER_PAGE = 80

function getUnavailableParentIds(transactionId, transactions = []) {
    if (!transactionId) return new Set()

    const unavailableIds = new Set([String(transactionId)])
    let foundChild = true

    while (foundChild) {
        foundChild = false
        transactions.forEach((transaction) => {
            if (
                transaction.parent_id != null &&
                unavailableIds.has(String(transaction.parent_id)) &&
                !unavailableIds.has(String(transaction.id))
            ) {
                unavailableIds.add(String(transaction.id))
                foundChild = true
            }
        })
    }

    return unavailableIds
}

export default function TransactionModal({ transaction, transactions = [], onSaved }) {
    const isEditing = Boolean(transaction?.id)
    const [iconSearch, setIconSearch] = useState("")
    const [visibleIconCount, setVisibleIconCount] = useState(ICONS_PER_PAGE)
    const { closeModal, hideLoading, showLoading, showNotification } = useGlobalContext()
    const {
        register,
        control,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(transactionSchema),
        defaultValues: {
            name: transaction?.name ?? "",
            type: transaction?.type ?? "expense",
            parent_id: transaction?.parent_id == null ? "" : String(transaction.parent_id),
            icon: transaction?.icon ?? "tag",
        },
    })

    const unavailableParentIds = useMemo(
        () => getUnavailableParentIds(transaction?.id, transactions),
        [transaction?.id, transactions]
    )
    const filteredIcons = useMemo(() => {
        const query = iconSearch.trim().toLowerCase()
        return iconOptions.filter((iconName) => iconName.toLowerCase().includes(query))
    }, [iconSearch])
    const visibleIcons = filteredIcons.slice(0, visibleIconCount)

    const submitTransaction = async (values) => {
        let user
        try {
            user = JSON.parse(localStorage.getItem("user") ?? "null")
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

        const parentId = values.parent_id ? Number(values.parent_id) : null
        const payload = {
            name: values.name,
            type: values.type,
            icon: values.icon,
            parent_id: isEditing ? parentId : parentId ?? 0,
            ...(isEditing ? {} : { user_id: userId }),
        }

        showLoading()
        try {
            if (isEditing) {
                await apiService.put(`transaction/${transaction.id}`, payload)
            } else {
                await apiService.post("transaction", payload)
            }

            closeModal()
            showNotification(
                "Thành công",
                isEditing ? "Đã cập nhật danh mục." : "Đã thêm danh mục mới.",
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
                ?? `Không thể ${isEditing ? "cập nhật" : "thêm"} danh mục. Vui lòng thử lại.`

            showNotification(`${isEditing ? "Cập nhật" : "Thêm"} danh mục thất bại`, message, "error")
        } finally {
            hideLoading()
        }
    }

    return (
        <form noValidate onSubmit={handleSubmit(submitTransaction)}>
            <FieldGroup className="max-w-xl">
                <Field>
                    <FieldLabel htmlFor="transaction-name">Note</FieldLabel>
                    <textarea
                        className="h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm"
                        id="transaction-name"
                        placeholder="Nhập ghi chú"
                        aria-invalid={Boolean(errors.name)}
                        {...register("name")}
                    />
                    <FieldError errors={[errors.name]} />
                </Field>

                <Field>
                    <FieldLabel htmlFor="transaction-parent">Danh mục cha</FieldLabel>
                    <select
                        id="transaction-parent"
                        className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                        aria-invalid={Boolean(errors.parent_id)}
                        {...register("parent_id")}
                    >
                        <option value="">Danh mục gốc</option>
                        {transactions
                            .filter((item) => !unavailableParentIds.has(String(item.id)))
                            .map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name} ({item.type === "income" ? "Thu nhập" : "Chi tiêu"})
                                </option>
                            ))}
                    </select>
                    <FieldError errors={[errors.parent_id]} />
                </Field>

                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Đang lưu..." : isEditing ? "Cập nhật" : "Lưu"}
                </Button>
            </FieldGroup>
        </form>
    )
}
