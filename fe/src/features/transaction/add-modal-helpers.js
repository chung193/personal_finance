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

const spokenDigits = { khong: 0, mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, lam: 5, nham: 5, sau: 6, bay: 7, tam: 8, chin: 9 }

function spokenNumber(tokens) {
    let total = 0
    let current = 0
    for (const token of tokens) {
        if (token in spokenDigits) current = spokenDigits[token]
        else if (/^\d+(?:[.,]\d+)?$/.test(token)) current = Number(token.replace(",", "."))
        else if (token === "tram") { total += (current || 1) * 100; current = 0 }
        else if (token === "muoi") { total += current ? current * 10 : 10; current = 0 }
        else if (["le", "linh"].includes(token)) continue
        else return null
    }
    return total + current
}

export function normalizeVoiceEntry(value) {
    const clean = value.toLowerCase().trim().replace(/^(?:(?:mình|tôi)\s+)?(?:đã\s+)?(?:chi|thu)\s+/u, "")
    const originalTokens = clean.split(/\s+/)
    const tokens = originalTokens.map((token) => token.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))
    const end = tokens.findIndex((token) => ["trieu", "tr", "nghin", "ngan", "k", "dong", "vnd"].includes(token))
    if (end < 0) return clean
    let amount = 0
    let group = []
    for (const token of tokens.slice(0, end + 1)) {
        if (["trieu", "tr"].includes(token)) {
            const value = spokenNumber(group)
            if (value == null) return clean
            amount += value * 1000000
            group = []
        } else if (["nghin", "ngan", "k"].includes(token)) {
            const value = spokenNumber(group)
            if (value == null) return clean
            amount += value * 1000
            group = []
        } else if (["dong", "vnd"].includes(token)) {
            const value = spokenNumber(group)
            if (value == null) return clean
            amount += value
            group = []
        } else {
            group.push(token)
        }
    }
    if (group.length) amount += spokenNumber(group) || 0
    return amount > 0 ? `${Math.round(amount)} ${originalTokens.slice(end + 1).join(" ")}`.trim() : clean
}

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

export function receiptTextToQuickEntry(text) {
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    const totalLine = [...lines].reverse().find((line) => /(t[oổ]ng|c[oộ]ng|thanh to[aá]n|ph[aả]i tr[aả]|total|amount due|grand total)/i.test(line))
    const amountSource = totalLine || lines[lines.length - 1] || ""
    const numbers = [...amountSource.matchAll(/\d[\d.,\s]{1,15}/g)].map(([value]) => Number(value.replace(/\D/g, "")))
        .filter((value) => Number.isSafeInteger(value) && value > 0 && value <= 999999999999)
    return numbers.length ? `${numbers[numbers.length - 1]} hóa đơn` : text.replace(/\s+/g, " ").slice(0, 255)
}

export async function recognizeReceipt(file, onProgress) {
    let worker
    try {
        worker = await createWorker("vie+eng", undefined, {
            logger: (progress) => {
                if (progress.status === "recognizing text") onProgress(Math.round((progress.progress || 0) * 100))
            },
        })
        const { data } = await worker.recognize(file)
        const text = data.text.trim()
        if (!text) throw new Error("Không đọc được chữ trong ảnh. Thử ảnh rõ và đủ sáng hơn.")
        return text
    } finally {
        await worker?.terminate()
    }
}
