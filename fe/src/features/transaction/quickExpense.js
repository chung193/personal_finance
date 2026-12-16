const normalize = text => text.toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\b(ca phe|ca fe|coffee|caphe)\b/g, "cafe")

const rules = [
    ["Cà phê & trà sữa", ["cafe", "tra sua", "bac xiu", "latte"]],
    ["Ăn uống", ["an sang", "an trua", "an toi", "com", "pho", "bun", "an uong"]],
    ["Di chuyển", ["grab", "taxi", "xe buyt", "di chuyen"]],
    ["Xăng xe", ["xang", "do xang"]],
    ["Mua sắm", ["mua sam", "shopee"]],
]

const contains = (phrase, word) => word && (" " + phrase + " ").includes(" " + word + " ")

export function quickExpense(text, categories) {
    const note = text.trim()
    const match = note.match(/^(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|tr|triệu|đ)?\s+(.+)$/iu)
    if (!match) return null
    const unit = match[2]?.toLowerCase()
    const scale = unit?.startsWith("tr") ? 1e6 : unit && unit !== "đ" ? 1000 : 1
    if (scale === 1 && !/^\d+(?:[.,]\d{3})?$/.test(match[1])) return null
    const amount = Number(match[1].replace(/[.,]/, scale === 1 ? "" : ".")) * scale
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 999999999999) return null
    const description = normalize(match[3])
    const expenses = categories.filter(item => item.type === "expense")
    const rule = rules.find(([, words]) => words.some(word => contains(description, word)))
    const category = expenses.find(item => normalize(item.name) === description)
        ?? expenses.find(item => contains(description, normalize(item.name)))
        ?? expenses.find(item => rule && (normalize(item.name) === normalize(rule[0])
            || rule[1].some(word => contains(normalize(item.name), word))))
    return { amount, note, category, suggestion: rule?.[0] }
}
