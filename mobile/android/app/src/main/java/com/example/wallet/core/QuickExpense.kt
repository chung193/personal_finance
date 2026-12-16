package com.example.wallet.core

import com.example.wallet.data.model.Category
import java.text.Normalizer

data class QuickExpense(val amount: Long, val note: String, val category: Category?, val suggestion: String?)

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

fun quickExpense(input: String, categories: List<Category>): QuickExpense? {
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
    val text = normalize(description)
    fun has(phrase: String, word: String) = word.isNotBlank() && " $word " in " $phrase "
    val rule = quickRules.find { (_, words) -> words.any { has(text, it) } }
    val expenses = categories.filter { it.type == "expense" }
    val category = expenses.find { normalize(it.name) == text }
        ?: expenses.find { has(text, normalize(it.name)) }
        ?: expenses.find { c -> rule != null && (normalize(c.name) == normalize(rule.first) ||
            rule.second.any { has(normalize(c.name), it) }) }
    return QuickExpense(amount, note, category, rule?.first)
}
