export function currentMonth() {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

export function budgetItemsFromResponse(response) {
    return response.data.data.budgets.map((item) => ({
        ...item,
        amount: String(item.amount),
    }))
}

export function getErrorMessage(error, fallback) {
    if (error.response?.status === 401) {
        return "Vui lòng đăng nhập để xem và quản lý ngân sách."
    }

    return error.response?.data?.message ?? fallback
}
