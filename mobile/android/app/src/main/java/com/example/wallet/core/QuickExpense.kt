package com.example.wallet.core

import com.example.wallet.data.model.Category
import com.example.wallet.data.model.Event
import com.example.wallet.data.model.Wallet
import java.text.Normalizer

data class QuickExpense(
    val amount: Long,
    val note: String,
    val category: Category?,
    val suggestion: String?,
    val type: String = "expense",
    val wallet: Wallet? = null,
    val event: Event? = null,
    val alternatives: List<Category> = emptyList(),
)

private val quickRules = listOf(
    "Cà phê & trà sữa" to listOf("cafe", "tra sua", "bac xiu", "latte"),
    "Đồ uống" to listOf("tra da", "nuoc ngot", "nuoc ep", "do uong"),
    "Ăn uống" to listOf("an sang", "an trua", "an toi", "com", "pho", "bun", "an uong", "canh", "rau", "thuc an"),
    "Di chuyển" to listOf("grab", "taxi", "xe buyt", "di chuyen"),
    "Xăng xe" to listOf("xang", "do xang"),
    "Mua sắm" to listOf("mua sam", "shopee")
)

private fun fold(text: String) = Normalizer.normalize(text.lowercase(), Normalizer.Form.NFD)
    .replace(Regex("""\p{M}+"""), "").replace('đ','d').replace(Regex("[^a-z0-9]+"), " ").trim()
private fun normalize(text: String) = fold(text)
    .replace(Regex("""\b(ca phe|ca fe|coffee|caphe)\b"""), "cafe")

data class QuickHints(val matches: List<Category>, val event: Event?, val suggestion: String?)

fun quickHints(input: String, categories: List<Category>, events: List<Event>, type: String = "expense"): QuickHints {
    fun has(text: String, word: String) = word.isNotBlank() && " $word " in " $text "
    val phrase = fold(input)
    val event = events.filter { !it.isCompleted && has(phrase, fold(it.name)) }
        .maxByOrNull { fold(it.name).length }
    val query = if (event == null) phrase else " $phrase ".replaceFirst(" ${fold(event.name)} ", " ").trim()
    val description = normalize(query)
    val candidates = categories.filter { it.type == type }
    val rule = if (type == "expense") quickRules.find { (_, words) -> words.any { has(description, it) } } else null
    val direct = candidates.filter { has(description, normalize(it.name)) }.maxByOrNull { normalize(it.name).length }
        ?: candidates.find { c -> rule != null && (normalize(c.name) == normalize(rule.first) ||
            rule.second.any { has(normalize(c.name), it) }) }
        ?: candidates.find { rule?.first == "Đồ uống" && normalize(it.name) == "an uong" }
    val matches = when {
        direct != null -> listOf(direct)
        query.isBlank() -> emptyList()
        else -> candidates.filter { query in fold(it.name) || description in normalize(it.name) }
    }
    return QuickHints(matches, event, rule?.first)
}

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
    events: List<Event> = emptyList(),
): QuickExpense? {
    val note = input.trim()
    val money = """(\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|tr|triệu|đ)?"""
    val leading = Regex("""$money\s+(.+)""", RegexOption.IGNORE_CASE).matchEntire(note)
    val match = leading ?: Regex("""\s$money$""", RegexOption.IGNORE_CASE).find(note) ?: return null
    val (digits, unit) = match.destructured
    val description = leading?.groupValues?.get(3) ?: note.substring(0, match.range.first).trim()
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
    val noteText = note.replaceFirst(description, cleanDescription).trim()
    val hints = quickHints(cleanDescription, categories, events)
    return QuickExpense(amount, noteText, hints.matches.singleOrNull(), hints.suggestion,
        wallet = wallet, event = hints.event, alternatives = hints.matches.filterIfMultiple())
}

private fun List<Category>.filterIfMultiple() = if (size > 1) this else emptyList()

fun spokenExpense(
    input: String,
    categories: List<Category>,
    wallets: List<Wallet> = emptyList(),
    events: List<Event> = emptyList(),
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

    val numericPattern = Regex("""(?<!\d)(\d{1,3}(?:[., ]\d{3})+|\d+(?:[.,]\d+)?)(?:\s*(k|nghìn|ngàn|triệu|tr|tỷ|đồng|đ)(?!\p{L}))?(?!\d)""", RegexOption.IGNORE_CASE)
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
        val number = if (multiplier > 1) match.groupValues[1].replace(',', '.') else digits.toString()
        amount = runCatching { number.toBigDecimal().multiply(multiplier.toBigDecimal()).longValueExact() }.getOrNull()
        if (amount != null) {
            removeStart = match.range.first
            removeEnd = match.range.last + 1
            break
        }
    }

    if (amount == null) {
        val unitIndex = normalizedTokens.indexOfLast { it in currencyUnits && it != "ngan" }
            .takeIf { it >= 0 } ?: wordTokens.indexOfFirst { it.value.equals("ngàn", true) }
        if (unitIndex >= 0) {
            var start = unitIndex
            while (start > 0 && normalizedTokens[start - 1] in numberWords) start--
            val end = if (normalizedTokens.getOrNull(unitIndex + 1) == "ruoi") unitIndex + 2 else unitIndex + 1
            val phrase = normalizedTokens.subList(start, end)
            amount = parseVietnameseNumber(phrase)
            if (amount != null) {
                removeStart = wordTokens[start].range.first
                removeEnd = wordTokens[end - 1].range.last + 1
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
    val (wallet, cleanNote) = detectWallet(note.replace(Regex("(?i)^(thu|chi)\\s+"), ""), wallets)
    val finalNote = cleanNote.ifBlank { note }
    val description = normalize(finalNote)
    val type = when {
        original.startsWith("thu ", true) -> "income"
        original.startsWith("chi ", true) -> "expense"
        listOf("luong", "nhan duoc", "thu nhap", "tien thuong", "ban duoc", "hoan tien")
            .any { " $it " in " $description " } -> "income"
        else -> "expense"
    }
    val hints = quickHints(finalNote, categories, events, type)
    return QuickExpense(parsedAmount, finalNote, hints.matches.singleOrNull(), hints.suggestion,
        type, wallet, hints.event, hints.matches.filterIfMultiple())
}

private fun parseVietnameseNumber(tokens: List<String>): Long? {
    val digits = mapOf(
        "khong" to 0L, "mot" to 1L, "hai" to 2L, "ba" to 3L, "bon" to 4L, "tu" to 4L,
        "nam" to 5L, "lam" to 5L, "sau" to 6L, "bay" to 7L, "tam" to 8L, "chin" to 9L,
    )
    var total = 0L
    var current = 0L
    for ((index, token) in tokens.withIndex()) {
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
            "linh", "le", "dong", "d" -> Unit
            "ruoi" -> total += when (tokens.getOrNull(index - 1)) {
                "trieu" -> 500_000L
                "nghin", "ngan" -> 500L
                else -> return null
            }
            "nghin", "ngan" -> { total += (if (current == 0L) 1L else current) * 1_000L; current = 0L }
            "trieu" -> { total += (if (current == 0L) 1L else current) * 1_000_000L; current = 0L }
            "ty" -> { total += (if (current == 0L) 1L else current) * 1_000_000_000L; current = 0L }
            else -> token.toLongOrNull()?.let { current += it } ?: return null
        }
    }
    return (total + current).takeIf { it > 0L }
}
