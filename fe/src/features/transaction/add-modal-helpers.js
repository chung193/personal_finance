import { z } from "zod"
import { createWorker } from "tesseract.js"
import apiService from "@/services/common"

export const noEventValue = "__no_event__"

export const transactionSchema = z.object({
    date: z.date(),
    amount: z.coerce.number().positive("Số tiền phải lớn hơn 0"),
    wallet_id: z.string().min(1, "Vui lòng chọn ví"),
    category_id: z.string().min(1, "Vui lòng chọn danh mục"),
    event_id: z.string(),
    note: z.string().trim().min(1, "Vui lòng nhập ghi chú").max(255, "Ghi chú không được vượt quá 255 ký tự"),
})

export function getCategories() {
    return apiService.get("category/all")
        .then(res => res.data.data)
}

export function getEvents() {
    return apiService.get("event/all")
        .then(res => res.data.data)
}

export async function getWallets() {
    const [own, shared] = await Promise.all([
        apiService.get("wallet/all"),
        apiService.get("families/wallets").catch(() => null),
    ])
    const common = shared?.data.data.map(wallet => ({
        ...wallet, name: "Chung · " + wallet.family_name + " · " + wallet.name,
    }))
    return { wallets: [...own.data.data, ...(common ?? [])], unavailable: !shared }
}

async function prepareReceipt(file) {
    if (typeof createImageBitmap !== "function") return file
    const bitmap = await createImageBitmap(file)
    try {
        const scale = Math.min(4, Math.max(1, 1200 / bitmap.width), 4000 / Math.max(bitmap.width, bitmap.height))
        if (scale === 1) return file
        const canvas = document.createElement("canvas")
        canvas.width = Math.round(bitmap.width * scale)
        canvas.height = Math.round(bitmap.height * scale)
        const context = canvas.getContext("2d")
        context.imageSmoothingQuality = "high"
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        return canvas
    } finally {
        bitmap.close()
    }
}

export async function recognizeReceipt(file, onProgress) {
    let worker
    try {
        worker = await createWorker("vie+eng", undefined, {
            logger: (progress) => {
                if (progress.status === "recognizing text") onProgress(Math.round((progress.progress || 0) * 100))
            },
        })
        await worker.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" })
        const { data } = await worker.recognize(await prepareReceipt(file))
        const text = data.text.trim()
        if (!text) throw new Error("Không đọc được chữ trong ảnh. Thử ảnh rõ và đủ sáng hơn.")
        return text
    } finally {
        await worker?.terminate()
    }
}
