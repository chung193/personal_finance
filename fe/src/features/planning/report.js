import { getMonthRange, getTransactionType } from "../analytics/financeAnalytics.js"

export function reportPeriod(year, quarter) {
    const start = quarter ? (quarter - 1) * 3 + 1 : 1
    const months = Array.from({ length: quarter ? 3 : 12 }, (_, i) =>
        year + "-" + String(start + i).padStart(2, "0"))
    return { months, from: months[0] + "-01", to: getMonthRange(months.at(-1)).toDate }
}

export function summarize(months, transactions) {
    const rows = months.map(month => ({ month, income: 0, expense: 0 }))
    const byMonth = new Map(rows.map(row => [row.month, row]))
    const byMember = new Map()
    const totals = { income: 0, expense: 0 }
    const groups = {
        income: { categories: new Map(), wallets: new Map() },
        expense: { categories: new Map(), wallets: new Map() },
    }
    for (const item of transactions) {
        const type = getTransactionType(item)
        const row = byMonth.get(item.date?.slice(0, 7))
        if (!row || !type || (item.status && item.status !== "completed")) continue
        const amount = Number(item.amount)
        if (!Number.isFinite(amount) || amount <= 0) continue
        row[type] += amount
        totals[type] += amount
        if (item.user_id != null) {
            const member = byMember.get(item.user_id) ?? { income: 0, expense: 0 }
            member[type] += amount
            byMember.set(item.user_id, member)
        }
        const { categories, wallets } = groups[type]
        const category = item.category.name || "Chưa đặt tên"
        categories.set(category, (categories.get(category) ?? 0) + amount)
        const id = item.wallet?.id ?? item.wallet_id
        const wallet = item.wallet?.name || (id == null ? "Không rõ ví" : "Ví " + id)
        const entry = wallets.get(id) ?? { name: wallet, amount: 0 }
        entry.amount += amount
        wallets.set(id, entry)
    }
    return { rows, totals, groups, byMember }
}

export function chartItems({ categories, wallets }) {
    const names = new Set()
    const duplicates = new Set()
    for (const { name } of wallets.values()) {
        if (names.has(name)) duplicates.add(name)
        names.add(name)
    }
    const descending = (a, b) => b.amount - a.amount
    return {
        categories: Array.from(categories, ([name, amount]) => ({ name, amount })).sort(descending),
        wallets: Array.from(wallets, ([id, { name, amount }]) => ({
            name: duplicates.has(name) ? name + " #" + id : name, amount,
        })).sort(descending),
    }
}
