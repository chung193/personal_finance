import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useGlobalContext } from "@/providers/globalProvider"
import apiService from "@/services/common"
import { bi } from "@/lib/bilingual"

const eventSchema = z.object({
    name: z.string().trim().min(1, "Vui lòng nhập tên sự kiện.").max(255, "Tên sự kiện không được vượt quá 255 ký tự."),
    description: z.string().max(2000, "Mô tả không được vượt quá 2000 ký tự."),
    start_date: z.string(),
    end_date: z.string(),
    is_completed: z.boolean(),
}).refine(
    (values) => !values.start_date || !values.end_date || values.end_date >= values.start_date,
    { path: ["end_date"], message: "Ngày kết thúc phải bằng hoặc sau ngày bắt đầu." }
)

function getValidationMessage(error, fallback) {
    const errors = error.response?.data?.errors
    if (errors && typeof errors === "object") {
        const message = Object.values(errors).flat().find((item) => typeof item === "string")
        if (message) return message
    }

    return error.response?.data?.message ?? fallback
}

export default function EventModal({ event, onSaved }) {
    const isEditing = Boolean(event?.id)
    const { closeModal, hideLoading, showLoading, showNotification } = useGlobalContext()
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(eventSchema),
        defaultValues: {
            name: event?.name ?? "",
            description: event?.description ?? "",
            start_date: event?.start_date ?? "",
            end_date: event?.end_date ?? "",
            is_completed: event?.is_completed ?? false,
        },
    })

    const submitEvent = async (values) => {
        const payload = {
            ...values,
            description: values.description.trim() || null,
            start_date: values.start_date || null,
            end_date: values.end_date || null,
        }

        showLoading()
        try {
            if (isEditing) {
                await apiService.put(`event/${event.id}`, payload)
            } else {
                await apiService.post("event", payload)
            }

            closeModal()
            showNotification(
                "Đã lưu sự kiện",
                isEditing ? "Thông tin sự kiện đã được cập nhật." : "Sự kiện mới đã được tạo.",
                "success"
            )
            await onSaved?.()
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể lưu sự kiện",
                getValidationMessage(error, "Vui lòng thử lại."),
                "error"
            )
        } finally {
            hideLoading()
        }
    }

    return (
        <form noValidate onSubmit={handleSubmit(submitEvent)}>
            <FieldGroup className="max-w-xl">
                <Field>
                    <FieldLabel htmlFor="event-name">Tên sự kiện</FieldLabel>
                    <Input
                        id="event-name"
                        autoFocus
                        placeholder="Nhập tên sự kiện"
                        aria-invalid={Boolean(errors.name)}
                        {...register("name")}
                    />
                    <FieldError errors={[errors.name]} />
                </Field>
                <Field>
                    <FieldLabel htmlFor="event-description">Mô tả</FieldLabel>
                    <Textarea
                        id="event-description"
                        placeholder="Mô tả sự kiện (không bắt buộc)"
                        aria-invalid={Boolean(errors.description)}
                        {...register("description")}
                    />
                    <FieldError errors={[errors.description]} />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field>
                        <FieldLabel htmlFor="event-start-date">Ngày bắt đầu</FieldLabel>
                        <Input
                            id="event-start-date"
                            type="date"
                            aria-invalid={Boolean(errors.start_date)}
                            {...register("start_date")}
                        />
                        <FieldError errors={[errors.start_date]} />
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="event-end-date">Ngày kết thúc</FieldLabel>
                        <Input
                            id="event-end-date"
                            type="date"
                            aria-invalid={Boolean(errors.end_date)}
                            {...register("end_date")}
                        />
                        <FieldError errors={[errors.end_date]} />
                    </Field>
                </div>
                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="size-4 accent-indigo-600" {...register("is_completed")} />
                    Đánh dấu sự kiện đã hoàn thành
                </label>
                <div className="flex justify-end">
                    <Button type="submit" className="rounded" disabled={isSubmitting}>
                        {isSubmitting ? bi("Đang lưu...", "Saving...") : isEditing ? bi("Lưu thay đổi", "Save changes") : bi("Tạo sự kiện", "Create event")}
                    </Button>
                </div>
            </FieldGroup>
        </form>
    )
}
