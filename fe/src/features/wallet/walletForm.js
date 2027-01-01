import { z } from "zod"
import {isWalletPhoto} from "@/utils/walletIcons"
export const walletIcons = Object.entries(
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

export const defaultIcon = walletIcons.find((icon) => icon.name === "wallet") ?? walletIcons[0]

export const walletSchema = z.object({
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
            (iconName) => isWalletPhoto(iconName) || walletIcons.some((icon) => icon.fileName === iconName),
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
