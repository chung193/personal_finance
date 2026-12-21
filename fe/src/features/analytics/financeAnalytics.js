export function getCurrentMonth() {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

export function getMonthRange(month) {
    const [year, monthNumber] = month.split("-").map(Number)
    const lastDay = new Date(year, monthNumber, 0).getDate()

    return {
        fromDate: `${month}-01`,
        toDate: `${month}-${String(lastDay).padStart(2, "0")}`,
        daysInMonth: lastDay,
    }
}

export function getElapsedDays(month) {
    const currentMonth = getCurrentMonth()
    if (month > currentMonth) return 0
    if (month === currentMonth) return new Date().getDate()
    return getMonthRange(month).daysInMonth
}

export function isTransactionInMonth(transaction, month) {
    return typeof transaction.date === "string" && transaction.date.slice(0, 7) === month
}

export function getTransactionType(transaction) {
    if (transaction.transaction_subtype === "transfer") return null

    const type = transaction.category?.type
    return type === "income" || type === "expense" ? type : null
}

function getWalletId(transaction) {
    const walletId = transaction.wallet?.id ?? transaction.wallet_id
    return walletId == null ? null : String(walletId)
}

function getWalletDelta(transaction) {
    const amount = Number(transaction.amount)
    if (!Number.isFinite(amount) || amount < 0) return 0

    if (transaction.transaction_subtype === "transfer") {
        if (transaction.transfer_direction === "in") return amount
        if (transaction.transfer_direction === "out") return -amount
        return 0
    }

    const type = getTransactionType(transaction)
    if (type === "income") return amount
    if (type === "expense") return -amount
    return 0
}

function roundMoney(amount) {
    return Math.round((amount + Number.EPSILON) * 100) / 100
}

export function getTotalWalletBalance(wallets) {
    return roundMoney(wallets.reduce((total, wallet) => {
        if (Number(wallet.include_in_total) !== 1) return total
        return total + (Number(wallet.current_balance) || 0)
    }, 0))
}

export function getWalletBalanceSummaries(wallets, transactions) {
    const transferNetByWallet = new Map()
    const activityNetByWallet = new Map()

    transactions.forEach((transaction) => {
        const walletId = getWalletId(transaction)
        if (walletId == null) return

        const target = transaction.transaction_subtype === "transfer"
            ? transferNetByWallet
            : activityNetByWallet
        target.set(walletId, (target.get(walletId) ?? 0) + getWalletDelta(transaction))
    })

    return wallets.map((wallet) => {
        const walletId = String(wallet.id)
        const storedAmount = wallet.amount == null ? Number.NaN : Number(wallet.amount)
        if (!Number.isFinite(storedAmount)) {
            return {
                ...wallet,
                initial_amount: null,
                current_balance: null,
                transfer_net_amount: null,
            }
        }

        const transferNetAmount = transferNetByWallet.get(walletId) ?? 0
        const activityNetAmount = activityNetByWallet.get(walletId) ?? 0

        // The stored amount already includes transfers, but not categorized transactions.
        const initialAmount = roundMoney(storedAmount - transferNetAmount)
        return {
            ...wallet,
            initial_amount: initialAmount,
            current_balance: roundMoney(storedAmount + activityNetAmount),
            transfer_net_amount: roundMoney(transferNetAmount),
        }
    })
}

export function addWalletBalancesAfterTransactions(transactions, wallets, allTransactions) {
    const walletSummaries = getWalletBalanceSummaries(wallets, allTransactions)
    const balancesByWallet = new Map(walletSummaries
        .filter((wallet) => wallet.initial_amount != null)
        .map((wallet) => [String(wallet.id), wallet.initial_amount]))
    const balancesAfterTransactions = new Map()

    allTransactions
        .slice()
        .sort((first, second) => (
            String(first.date).slice(0, 10).localeCompare(String(second.date).slice(0, 10))
            || Number(first.id) - Number(second.id)
        ))
        .forEach((transaction) => {
            const walletId = getWalletId(transaction)
            if (walletId == null || !balancesByWallet.has(walletId)) return

            const balance = roundMoney(balancesByWallet.get(walletId) + getWalletDelta(transaction))
            balancesByWallet.set(walletId, balance)
            balancesAfterTransactions.set(String(transaction.id), balance)
        })

    return transactions.map((transaction) => ({
        ...transaction,
        balance_after: balancesAfterTransactions.get(String(transaction.id)) ?? null,
    }))
}
