import { quickHints } from "./quickExpense.js"

const fold = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d")
const price = /(?:^|\s|:)(\d{1,3}(?:[.,]\s?\d{3})+|\d{4,})\s*(?:vnd|vnđ|đ|d|đồng)?\s*$/iu

export function parseReceipt(text, categories, wallets) {
    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
    const items = []
    let total
    let cash = false
    for (const line of lines) {
        const normalized = fold(line)
        if (/\b(tien mat|cash)\b/.test(normalized)) cash = true
        const match = line.match(price)
        if (!match) continue
        const amount = Number(match[1].replace(/\D/g, ""))
        if (amount < 1000 || amount > 999999999999) continue
        if (/^(?:tong\b|thanh toan|thanh tien|phai tra|can tra|(?:grand )?total|amount due)/.test(normalized)) {
            total = amount
            continue
        }
        if (total || /\b(dt|tel|phone|hotline|wifi|mst|thue|vat|tax|subtotal|giam gia|discount|tien khach|tien mat|tien thua|tien thoi|cash|change|hoa don|sdt|ban)\b/.test(normalized)) continue
        const description = line.slice(0, match.index).trim()
            .replace(/^\d+\s*[xX.]?\s+/, "").replace(/\s+\d+(?:\s+[xX]?\s*[\d.,]+)?$/, "").trim().slice(0, 80)
        if ((description.match(/\p{L}/gu) ?? []).length < 3) continue
        const { matches } = quickHints(description, categories)
        items.push({ description, amount, category: matches.length === 1 ? matches[0] : null })
    }
    const sum = items.reduce((result, item) => result + item.amount, 0)
    const merchant = lines[0]?.slice(0, 80) || "Hóa đơn"
    const dateMatch = text.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b/)
    let date
    if (dateMatch) {
        const [, d, m, y] = dateMatch.map(Number)
        const value = new Date(y, m - 1, d)
        if (value.getFullYear() === y && value.getMonth() === m - 1 && value.getDate() === d) date = value
    }
    const candidates = wallets.filter(wallet => cash && wallet.wallet_type === "cash")
    const wallet = candidates.length === 1 ? candidates[0] : wallets.length === 1 ? wallets[0] : null
    const { matches } = quickHints(merchant, categories)
    const category = matches.length === 1 ? matches[0] : items.every(item => item.category === items[0].category) ? items[0]?.category : null
    return { items, sum, date, wallet, total, combined: { description: merchant, amount: total ?? sum, category } }
}
