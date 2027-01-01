const digits = { khong: 0, mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, lam: 5, sau: 6, bay: 7, tam: 8, chin: 9 }
const scales = { trieu: 1000000, tr: 1000000, nghin: 1000, ngan: 1000, k: 1000, dong: 1, d: 1, vnd: 1 }

export function normalizeVoiceEntry(value) {
    const clean = value.toLowerCase().trim().replace(/[.!?]+$/, "")
        .replace(/^(?:(?:mình|tôi)\s+)?(?:đã\s+)?(?:chi\s+)?/u, "")
        .replace(/(\d)(k|tr|đ|nghìn|ngàn|triệu)(?=\s|$)/gu, "$1 $2")
    const words = clean.split(/\s+/)
    const tokens = words.map(word => word.normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d"))
    for (let start = 0; start < tokens.length; start++) {
        let amount = 0, group = 0, end = start
        for (let i = start; i < tokens.length; i++) {
            const word = tokens[i]
            if (Object.hasOwn(digits, word)) group += digits[word]
            else if (/^\d+(?:[.,]\d+)*$/.test(word)) {
                group = /^\d{1,3}(?:[.,]\d{3})+$/.test(word) ? Number(word.replace(/\D/g, "")) : Number(word.replace(",", "."))
                if (group >= 1000 && !Object.hasOwn(scales, tokens[i + 1])) {
                    amount += group
                    end = i + 1
                    break
                }
            } else if (word === "tram" && group) group *= 100
            else if (word === "muoi") group = group - group % 100 + (group % 100 || 1) * 10
            else if (Object.hasOwn(scales, word) && (group || (amount && scales[word] === 1))) {
                amount += group * scales[word]
                group = 0
                end = i + 1
                if (scales[word] === 1) break
            } else if (word === "ruoi" && amount && scales[tokens[i - 1]]) {
                amount += scales[tokens[i - 1]] / 2
                end = i + 1
            } else if (!["le", "linh"].includes(word)) break
        }
        if (amount > 0 && Number.isSafeInteger(amount)) {
            const note = [...words.slice(0, start), ...words.slice(end)].filter(w => !["hết", "khoảng", "tầm"].includes(w))
            const income = note[0] === "thu"
            if (income) note.shift()
            return `${income ? "thu " : ""}${amount} ${note.join(" ")}`.trim()
        }
    }
    return clean
}
