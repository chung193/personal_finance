package com.example.wallet.core

import com.example.wallet.data.model.Category
import com.example.wallet.data.model.Wallet
import java.text.Normalizer

data class QuickExpense(
    val amount: Long,
    val note: String,
    val category: Category?,
    val suggestion: String?,
    val type: String = "expense",
    val wallet: Wallet? = null,
)

private val quickRules = listOf(
    "Cà phê & trà sữa" to listOf("cafe", "tra sua", "bac xiu", "latte"),
    "Ăn uống" to listOf("an sang", "an trua", "an toi", "com", "pho", "bun", "an uong"),
    "Di chuyển" to listOf("grab", "taxi", "xe buyt", "di chuyen"),
    "Xăng xe" to listOf("xang", "do xang"),
    "Mua sắm" to listOf("mua sam", "shopee")
)

private fun normalize(text: String) = Normalizer.normalize(text.lowercase(), Normalizer.Form.NFD)
    .replace(Regex("""\p{M}+"""), "").replace('đ','d').replace(Regex("[^a-z0-9]+"), " ").trim()
    .replace(Regex("""\b(ca phe|ca fe|coffee|caphe)\b"""), "cafe")

/**
 * Detects a wallet name at the end of the description, preferring the longest match
 * (mirrors the web app's quickExpense wallet suffix behaviour).
 */
private fun detectWallet(rawDescription: String, wallets: List<Wallet>): Pair<Wallet?, String> {
    if (wallets.isEmpty()) return null to rawDescription
    val normalizedDescription = normalize(rawDescription)
    val wallet = wallets.sortedByDescending { normalize(it.name).length }
        .firstOrNull { item ->
            val name = normalize(item.name)
            name.isNotBlank() && (normalizedDescription == name || normalizedDescription.endsWith(" $name"))
        } ?: return null to rawDescription
    val wordsToRemove = wallet.name.trim().split(Regex("\\s+")).size
    return wallet to dropLastWords(rawDescription, wordsToRemove)
}

private fun dropLastWords(raw: String, count: Int): String {
    var end = raw.length
    var remaining = count
    while (remaining > 0 && end > 0) {
        while (end > 0 && raw[end - 1].isWhitespace()) end--
        while (end > 0 && !raw[end - 1].isWhitespace()) end--
        remaining--
    }
    return raw.substring(0, end).trimEnd()
}

fun quickExpense(
    input: String,
    categories: List<Category>,
    wallets: List<Wallet> = emptyList(),
): QuickExpense? {
    val note = input.trim()
    val (digits, unit, description) = Regex("""(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|tr|triệu|đ)?\s+(.+)""",
        RegexOption.IGNORE_CASE).matchEntire(note)?.destructured ?: return null
    val power = when (unit.lowercase()) {
        "", "đ" -> 0
        "tr", "triệu" -> 6
        else -> 3
    }
    if (power == 0 && !digits.matches(Regex("""\d+(?:[.,]\d{3})?"""))) return null
    val number = if (power == 0) digits.filter(Char::isDigit) else digits.replace(',', '.')
    val amount = runCatching { number.toBigDecimal().movePointRight(power).longValueExact() }.getOrNull() ?: return null
    if (amount <= 0) return null
    val (wallet, cleanDescription) = detectWallet(description, wallets)
    val noteText = if (wallet == null) {
        note
    } else {
        val wordsToRemove = wallet.name.trim().split(Regex("\\s+")).size
        dropLastWords(note, wordsToRemove).ifBlank { note }
    }
    val text = normalize(cleanDescription)
    fun has(phrase: String, word: String) = word.isNotBlank() && " $word " in " $phrase "
    val rule = quickRules.find { (_, words) -> words.any { has(text, it) } }
    val expenses = categories.filter { it.type == "expense" }
    val category = expenses.find { normalize(it.name) == text }
        ?: expenses.find { has(text, normalize(it.name)) }
        ?: expenses.find { c -> rule != null && (normalize(c.name) == normalize(rule.first) ||
            rule.second.any { has(normalize(c.name), it) }) }
    return QuickExpense(amount, noteText, category, rule?.first, wallet = wallet)
}

fun spokenExpense(
    input: String,
    categories: List<Category>,
    wallets: List<Wallet> = emptyList(),
): QuickExpense? {
    val original = input.trim()
    if (original.isEmpty()) return null
    val wordTokens = Regex("\\S+").findAll(original).toList()
    val normalizedTokens = wordTokens.map { normalize(it.value).trim() }
    val numberWords = setOf(
        "khong", "mot", "hai", "ba", "bon", "tu", "nam", "lam", "sau", "bay", "tam", "chin",
        "muoi", "tram", "linh", "le", "ruoi", "nghin", "ngan", "trieu", "ty", "dong", "d",
    )
    val currencyUnits = setOf("k", "nghin", "ngan", "trieu", "ty", "dong", "d")
    var amount: Long? = null
    var removeStart = -1
    var removeEnd = -1

    val numericPattern = Regex("(?<!\\d)(\\d{1,3}(?:[., ]\\d{3})+|\\d+)\\s*(k|nghìn|ngàn|triệu|tr|tỷ|đồng|đ)?(?!\\d)", RegexOption.IGNORE_CASE)
    for (match in numericPattern.findAll(original)) {
        val digits = match.groupValues[1].filter(Char::isDigit).toLongOrNull() ?: continue
        val unit = normalize(match.groupValues[2])
        val hasGrouping = match.groupValues[1].any { it == '.' || it == ',' || it == ' ' }
        if (unit.isBlank() && !hasGrouping && digits < 1_000L) continue
        val multiplier = when (unit) {
            "k", "nghin", "ngan" -> 1_000L
            "tr", "trieu" -> 1_000_000L
            "ty" -> 1_000_000_000L
            else -> 1L
        }
        amount = runCatching { Math.multiplyExact(digits, multiplier) }.getOrNull()
        if (amount != null) {
            removeStart = match.range.first
            removeEnd = match.range.last + 1
            break
        }
    }

    if (amount == null) {
        val unitIndex = normalizedTokens.indexOfLast { it in currencyUnits }
        if (unitIndex >= 0) {
            var start = unitIndex
            while (start > 0 && normalizedTokens[start - 1] in numberWords) start--
            val phrase = normalizedTokens.subList(start, unitIndex + 1)
            amount = parseVietnameseNumber(phrase)
            if (amount != null) {
                removeStart = wordTokens[start].range.first
                removeEnd = wordTokens[unitIndex].range.last + 1
            }
        }
    }
    val parsedAmount = amount?.takeIf { it > 0L } ?: return null

    val note = if (removeStart >= 0) {
        original.removeRange(removeStart, removeEnd)
            .replace(Regex("(?i)\\b(hết|khoảng|tầm)\\b"), " ")
            .replace(Regex("\\s+"), " ")
            .trim(' ', ',', '.', ';', ':', '-')
            .ifBlank { original }
    } else original
    val (wallet, cleanNote) = detectWallet(note, wallets)
    val finalNote = cleanNote.ifBlank { note }
    val description = normalize(finalNote)
    val type = if (listOf("luong", "nhan duoc", "thu nhap", "tien thuong", "ban duoc", "hoan tien")
            .any { " $it " in " $description " }) "income" else "expense"
    fun hasPhrase(text: String, phrase: String) = phrase.isNotBlank() && " $phrase " in " $text "
    val rule = if (type == "expense") quickRules.find { (_, words) -> words.any { hasPhrase(description, it) } } else null
    val matchingCategories = categories.filter { it.type == type }
    val category = matchingCategories.find { normalize(it.name) == description }
        ?: matchingCategories.find { hasPhrase(description, normalize(it.name)) }
        ?: matchingCategories.find { candidate -> type == "expense" && rule != null &&
            (normalize(candidate.name) == normalize(rule.first) || rule.second.any { hasPhrase(normalize(candidate.name), it) }) }
    return QuickExpense(parsedAmount, finalNote, category, rule?.first, type, wallet)
}

private fun parseVietnameseNumber(tokens: List<String>): Long? {
    val digits = mapOf(
        "khong" to 0L, "mot" to 1L, "hai" to 2L, "ba" to 3L, "bon" to 4L, "tu" to 4L,
        "nam" to 5L, "lam" to 5L, "sau" to 6L, "bay" to 7L, "tam" to 8L, "chin" to 9L,
    )
    var total = 0L
    var current = 0L
    for (token in tokens) {
        val digit = digits[token]
        if (digit != null) {
            current += digit
            continue
        }
        when (token) {
            "muoi" -> current = if (current >= 100L) {
                (current / 100L) * 100L + (current % 100L) * 10L
            } else (if (current == 0L) 1L else current) * 10L
            "tram" -> current = (if (current == 0L) 1L else current) * 100L
            "linh", "le", "ruoi", "dong", "d" -> Unit
            "nghin", "ngan" -> { total += (if (current == 0L) 1L else current) * 1_000L; current = 0L }
            "trieu" -> { total += (if (current == 0L) 1L else current) * 1_000_000L; current = 0L }
            "ty" -> { total += (if (current == 0L) 1L else current) * 1_000_000_000L; current = 0L }
            else -> token.toLongOrNull()?.let { current += it } ?: return null
        }
    }
    return (total + current).takeIf { it > 0L }
}
