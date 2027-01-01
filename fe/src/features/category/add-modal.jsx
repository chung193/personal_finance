import CategoryIconField from "./CategoryIconField"
import { useMemo } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { DynamicIcon } from "@/components/CategoryGlyph"
import { iconNames } from "@/utils/categoryIcons"
import { CornerDownRight, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useGlobalContext } from "@/providers/globalContext"
import apiService from "@/services/common"
import { getStoredAuthUser } from "@/utils/auth"
import { bi } from "@/lib/bilingual"
import { orderCategoriesAsTree } from "./category-tree"

const categorySchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Vui lòng nhập tên danh mục.")
        .max(255, "Tên danh mục không được vượt quá 255 ký tự."),
    type: z.enum(["expense", "income"]),
    parent_id: z.string()
        .refine((value) => value === "" || /^[1-9]\d*$/.test(value), "Danh mục cha không hợp lệ."),
    icon: z.string().trim().min(1, "Vui lòng chọn biểu tượng."),
})


function getUnavailableParentIds(categoryId, categories) {
    if (!categoryId) return new Set()

    const unavailableIds = new Set([String(categoryId)])
    let foundChild = true

    while (foundChild) {
        foundChild = false
        categories.forEach((category) => {
            if (
                category.parent_id != null &&
                unavailableIds.has(String(category.parent_id)) &&
                !unavailableIds.has(String(category.id))
            ) {
                unavailableIds.add(String(category.id))
                foundChild = true
            }
        })
    }

    return unavailableIds
}

export default function CategoryModal({ category, categories, onSaved }) {
    const isEditing = Boolean(category?.id)
    const { closeModal, hideLoading, showLoading, showNotification } = useGlobalContext()
    const {
        register,
        control,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(categorySchema),
        defaultValues: {
            name: category?.name ?? "",
            type: category?.type ?? "expense",
            parent_id: category?.parent_id == null ? "" : String(category.parent_id),
            icon: category?.icon ?? "tag",
        },
    })

    const unavailableParentIds = useMemo(
        () => getUnavailableParentIds(category?.id, categories),
        [category?.id, categories]
    )
    const selectedType = useWatch({ control, name: "type" })
    const parentOptions = useMemo(
        () => orderCategoriesAsTree(categories)
            .filter((item) => item.type === selectedType && !unavailableParentIds.has(String(item.id))),
        [categories, selectedType, unavailableParentIds]
    )
    const submitCategory = async (values) => {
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
                await apiService.put(`category/${category.id}`, payload)
            } else {
                await apiService.post("category", payload)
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
        <form noValidate onSubmit={handleSubmit(submitCategory)}>
            <FieldGroup className="max-w-xl">
                <Field>
                    <FieldLabel htmlFor="category-name">Tên danh mục</FieldLabel>
                    <Input
                        id="category-name"
                        className="rounded-lg focus-visible:border-ring focus-visible:ring-ring/30"
                        placeholder="Nhập tên danh mục"
                        aria-invalid={Boolean(errors.name)}
                        {...register("name")}
                    />
                    <FieldError errors={[errors.name]} />
                </Field>
                <Field>
                    <FieldLabel htmlFor="category-type">Loại danh mục</FieldLabel>
                    <select
                        id="category-type"
                        className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                        aria-invalid={Boolean(errors.type)}
                        {...register("type")}
                    >
                        <option value="expense">Chi tiêu</option>
                        <option value="income">Thu nhập</option>
                    </select>
                    <FieldError errors={[errors.type]} />
                </Field>
                <Field>
                    <FieldLabel htmlFor="category-parent">Danh mục cha</FieldLabel>
                    <Controller
                        name="parent_id"
                        control={control}
                        render={({ field }) => (
                            <div
                                id="category-parent"
                                className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-input p-2"
                                role="tree"
                                aria-label="Cây danh mục cha"
                            >
                                <button
                                    type="button"
                                    role="treeitem"
                                    aria-selected={field.value === ""}
                                    className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm ${
                                        field.value === "" ? "bg-primary/10 text-primary" : "hover:bg-muted"
                                    }`}
                                    onClick={() => field.onChange("")}
                                >
                                    <Tag aria-hidden="true" className="size-4 shrink-0" />
                                    <span>Danh mục gốc</span>
                                </button>
                                {parentOptions.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        role="treeitem"
                                        aria-selected={field.value === String(item.id)}
                                        className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm ${
                                            field.value === String(item.id) ? "bg-primary/10 text-primary" : "hover:bg-muted"
                                        }`}
                                        style={{ paddingLeft: `${0.5 + (item.depth ?? 0) * 1.25}rem` }}
                                        onClick={() => field.onChange(String(item.id))}
                                    >
                                        {item.depth > 0 && <CornerDownRight aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />}
                                        {iconNames.includes(item.icon)
                                            ? <DynamicIcon name={item.icon} aria-hidden="true" className="size-4 shrink-0" />
                                            : <Tag aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
                                        <span>{item.name}</span>
                                    </button>
                                ))}
                                {parentOptions.length === 0 && (
                                    <p className="px-2 py-2 text-sm text-muted-foreground">Chưa có danh mục cha cùng loại.</p>
                                )}
                            </div>
                        )}
                    />
                    <FieldError errors={[errors.parent_id]} />
                </Field>
                <CategoryIconField category={category} control={control} errors={errors}/>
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
