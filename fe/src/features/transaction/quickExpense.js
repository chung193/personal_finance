const fold = text => text.toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ").trim()
const normalize = text => fold(text).replace(/\b(ca phe|ca fe|coffee|caphe)\b/g, "cafe")

const rules = [
    ["Cà phê & trà sữa", ["cafe", "tra sua", "bac xiu", "latte"]],
    ["Đồ uống", ["tra da", "nuoc ngot", "nuoc ep", "do uong"]],
    ["Ăn uống", ["an sang", "an trua", "an toi", "com", "pho", "bun", "an uong", "canh", "rau", "thuc an"]],
    ["Di chuyển", ["grab", "taxi", "xe buyt", "di chuyen"]],
    ["Xăng xe", ["xang", "do xang"]],
    ["Mua sắm", ["mua sam", "shopee"]],
]

const contains = (phrase, word) => word && (" " + phrase + " ").includes(" " + word + " ")

export function quickHints(text, categories, events = [], type = "expense") {
    const phrase = fold(text)
    const event = events.filter(item => !item.is_completed && contains(phrase, fold(item.name)))
        .sort((a, b) => fold(b.name).length - fold(a.name).length)[0]
    const query = event ? ` ${phrase} `.replace(` ${fold(event.name)} `, " ").trim() : phrase
    const description = normalize(query)
    const expenses = categories.filter(item => item.type === type)
    const rule = type === "expense" ? rules.find(([, words]) => words.some(word => contains(description, word))) : null
    const direct = expenses.filter(item => contains(description, normalize(item.name)))
        .sort((a, b) => normalize(b.name).length - normalize(a.name).length)[0]
        ?? expenses.find(item => rule && (normalize(item.name) === normalize(rule[0])
            || rule[1].some(word => contains(normalize(item.name), word))))
    const fallback = rule?.[0] === "Đồ uống" && expenses.find(item => normalize(item.name) === "an uong")
    const matches = direct || fallback ? [direct || fallback] : query ? expenses.filter(item =>
        fold(item.name).includes(query) || normalize(item.name).includes(description)) : []
    return { matches, event, suggestion: rule?.[0] }
}

const amountPattern = /(?:^|\s)(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|tr|triệu|đ)?$/iu

export function quickExpense(text, categories, wallets = [], events = []) {
    const type = /^thu\s/i.test(text.trim()) ? "income" : "expense"
    const note = text.trim().replace(/^(thu|chi)\s+/i, "")
    const leading = note.match(/^(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|tr|triệu|đ)?\s+(.+)$/iu)
    const match = leading ?? note.match(amountPattern)
    if (!match) return null
    const rawDescription = leading ? leading[3] : note.slice(0, match.index).trim()
    if (!rawDescription) return null
    const unit = match[2]?.toLowerCase()
    const scale = unit?.startsWith("tr") ? 1e6 : unit && unit !== "đ" ? 1000 : 1
    if (scale === 1 && !/^\d+(?:[.,]\d{3})?$/.test(match[1])) return null
    const amount = Number(match[1].replace(/[.,]/, scale === 1 ? "" : ".")) * scale
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 999999999999) return null
    const normalizedDescription = normalize(rawDescription)
    const wallet = [...wallets].sort((a, b) => normalize(b.name).length - normalize(a.name).length)
        .find(item => normalizedDescription.endsWith(` ${normalize(item.name)}`) || normalizedDescription === normalize(item.name))
    let descriptionText = rawDescription
    if (wallet) {
        const wordsToRemove = String(wallet.name).trim().split(/\s+/).length
        descriptionText = rawDescription.trim().split(/\s+/).slice(0, -wordsToRemove).join(" ").trim()
    }
    const { matches, event, suggestion } = quickHints(descriptionText, categories, events, type)
    return {
        amount, note: note.replace(rawDescription, descriptionText).trim(),
        category: matches.length === 1 ? matches[0] : undefined, suggestion,
        ...(matches.length > 1 && { alternatives: matches }),
        ...(type === "income" && { type }),
        ...(wallet && { wallet }), ...(event && { event }),
    }
}
