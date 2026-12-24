import { useMemo, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { DynamicIcon, iconNames } from "lucide-react/dynamic"
import { CornerDownRight, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useGlobalContext } from "@/providers/globalContext"
import apiService from "@/services/common"
import { getStoredAuthUser } from "@/utils/auth"
import { bi } from "@/lib/bilingual"
import { orderCategoriesAsTree } from "./category-tree"

const iconOptions = [...iconNames].sort((first, second) => first.localeCompare(second))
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

const ICONS_PER_PAGE = 80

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
    const [iconSearch, setIconSearch] = useState("")
    const [visibleIconCount, setVisibleIconCount] = useState(ICONS_PER_PAGE)
    const { closeModal, hideLoading, showLoading, showNotification } = useGlobalContext()
    const {
        register,
        control,
        watch,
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
    const selectedType = watch("type")
    const parentOptions = useMemo(
        () => orderCategoriesAsTree(categories)
            .filter((item) => item.type === selectedType && !unavailableParentIds.has(String(item.id))),
        [categories, selectedType, unavailableParentIds]
    )
    const filteredIcons = useMemo(() => {
        const query = iconSearch.trim().toLowerCase()
        return iconOptions.filter((iconName) => iconName.toLowerCase().includes(query))
    }, [iconSearch])
    const visibleIcons = filteredIcons.slice(0, visibleIconCount)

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
                <Field>
                    <FieldLabel>Biểu tượng Lucide</FieldLabel>
                    <Controller
                        name="icon"
                        control={control}
                        render={({ field }) => (
                            <>
                                <Input
                                    className="rounded-lg focus-visible:border-ring focus-visible:ring-ring/30"
                                    value={iconSearch}
                                    onChange={(event) => {
                                        setIconSearch(event.target.value)
                                        setVisibleIconCount(ICONS_PER_PAGE)
                                    }}
                                    placeholder="Tìm trong toàn bộ biểu tượng Lucide"
                                    aria-label="Tìm biểu tượng Lucide"
                                />
                                <div
                                    className="mt-2 grid max-h-64 grid-cols-5 gap-2 overflow-y-auto p-1 sm:grid-cols-8"
                                    role="group"
                                    aria-label="Chọn biểu tượng danh mục"
                                >
                                    {visibleIcons.map((iconName) => (
                                        <Button
                                            key={iconName}
                                            type="button"
                                            variant="outline"
                                            aria-pressed={field.value === iconName}
                                            aria-label={`Chọn biểu tượng ${iconName}`}
                                            title={iconName}
                                            className={`aspect-square h-auto w-full rounded p-1.5 ${
                                                field.value === iconName
                                                    ? "border-primary bg-primary/10 text-primary"
                                                    : "border-border hover:bg-muted"
                                            }`}
                                            onClick={() => field.onChange(iconName)}
                                            onBlur={field.onBlur}
                                        >
                                            <DynamicIcon name={iconName} aria-hidden="true" className="size-5" />
                                        </Button>
                                    ))}
                                </div>
                                {visibleIcons.length === 0 && (
                                    <p className="text-sm text-muted-foreground">Không tìm thấy biểu tượng phù hợp.</p>
                                )}
                                {visibleIcons.length < filteredIcons.length && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="mt-2 w-full rounded"
                                        onClick={() => setVisibleIconCount((count) => count + ICONS_PER_PAGE)}
                                    >
                                        {bi("Hiện thêm", "Show more")}
                                    </Button>
                                )}
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Đang hiển thị {visibleIcons.length} / {filteredIcons.length} biểu tượng phù hợp
                                    {field.value && ` · Đã chọn: ${field.value}`}
                                </p>
                            </>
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
