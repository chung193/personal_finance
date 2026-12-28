import { getTransactionType } from "@/features/analytics/financeAnalytics"

export const typePresentation = {
    expense: {
        label: "Chi",
        className: "bg-rose-500",
        textClassName: "text-rose-700 dark:text-rose-300",
    },
    income: {
        label: "Thu",
        className: "bg-emerald-500",
        textClassName: "text-emerald-700 dark:text-emerald-300",
    },
}

export function buildBreakdowns(transactions) {
    const result = {
        income: 0,
        expense: 0,
        categories: { income: new Map(), expense: new Map() },
        wallets: { income: new Map(), expense: new Map() },
    }

    transactions.forEach((transaction) => {
        const type = getTransactionType(transaction)
        if (!type) return

        const amount = Number(transaction.amount)
        if (!Number.isFinite(amount) || amount < 0) return
        result[type] += amount

        const category = transaction.category
        if (category) {
            const id = String(category.id ?? category.name)
            const entry = result.categories[type].get(id) ?? {
                id,
                name: category.name ?? "Không phân loại",
                icon: category.icon,
                amount: 0,
            }
            entry.amount += amount
            result.categories[type].set(id, entry)
        }

        const wallet = transaction.wallet
        if (wallet) {
            const id = String(wallet.id ?? wallet.name)
            const entry = result.wallets[type].get(id) ?? {
                id,
                name: wallet.name ?? "Không xác định",
                icon: wallet.icon,
                amount: 0,
            }
            entry.amount += amount
            result.wallets[type].set(id, entry)
        }
    })

    const toSortedList = (map) => [...map.values()].sort((first, second) => second.amount - first.amount)
    return {
        ...result,
        categories: {
            income: toSortedList(result.categories.income),
            expense: toSortedList(result.categories.expense),
        },
        wallets: {
            income: toSortedList(result.wallets.income),
            expense: toSortedList(result.wallets.expense),
        },
    }
}

export function buildWeeklyFlow(transactions, daysInMonth) {
    const weeks = Array.from({ length: Math.ceil(daysInMonth / 7) }, (_, index) => {
        const startDay = index * 7 + 1
        return {
            index: index + 1,
            startDay,
            endDay: Math.min(startDay + 6, daysInMonth),
            income: 0,
            expense: 0,
        }
    })

    transactions.forEach((transaction) => {
        const type = getTransactionType(transaction)
        const day = Number(transaction.date?.slice(8, 10))
        const amount = Number(transaction.amount)
        if (!type || !Number.isInteger(day) || day < 1 || day > daysInMonth || !Number.isFinite(amount) || amount < 0) {
            return
        }
        const week = weeks[Math.floor((day - 1) / 7)]
        if (week) week[type] += amount
    })

    return weeks
}
