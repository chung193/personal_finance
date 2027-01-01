package com.example.wallet.core

import java.text.NumberFormat
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.abs
import kotlin.math.roundToLong

private val viLocale: Locale = Locale.forLanguageTag("vi-VN")
private val displayDateFormatter = DateTimeFormatter.ofPattern("dd/MM/yyyy")
private val groupDateFormatter = DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy", viLocale)
private val groupDateFormatterEn = DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy", Locale.ENGLISH)

fun formatMoney(amount: Double, withCurrency: Boolean = true): String {
    val rounded = if (abs(amount - amount.roundToLong()) < 0.005) amount.roundToLong() else amount
    val formatted = NumberFormat.getNumberInstance(viLocale).apply {
        maximumFractionDigits = 0
    }.format(rounded)
    return if (withCurrency) "$formatted ₫" else formatted
}

fun formatMoney(amount: Long, withCurrency: Boolean = true): String {
    val formatted = NumberFormat.getNumberInstance(viLocale).format(amount)
    return if (withCurrency) "$formatted ₫" else formatted
}

fun formatSignedMoney(amount: Double, isIncome: Boolean): String {
    val sign = if (isIncome) "+" else "−"
    return "$sign${formatMoney(abs(amount))}"
}

fun formatDisplayDate(isoDate: String?): String {
    if (isoDate.isNullOrBlank()) return "Không xác định"
    return runCatching {
        LocalDate.parse(isoDate.take(10)).format(displayDateFormatter)
    }.getOrDefault(isoDate)
}

fun formatGroupDate(isoDate: String?, locale: Locale = viLocale): String {
    if (isoDate.isNullOrBlank()) return "Không xác định ngày"
    val formatter = if (locale.language == "en") groupDateFormatterEn else groupDateFormatter
    return runCatching {
        LocalDate.parse(isoDate.take(10)).format(formatter)
    }.getOrDefault(isoDate)
}

fun currentYearMonth(): YearMonth = YearMonth.now()

fun YearMonth.toMonthString(): String = toString() // YYYY-MM

fun YearMonth.toDisplayLabel(): String = "Tháng ${monthValue.toString().padStart(2, '0')}/$year"

fun monthDateRange(month: String): Pair<String, String> {
    val ym = YearMonth.parse(month)
    return ym.atDay(1).toString() to ym.atEndOfMonth().toString()
}

fun elapsedDaysInMonth(month: String): Int {
    val ym = YearMonth.parse(month)
    val now = YearMonth.now()
    return when {
        ym.isAfter(now) -> 0
        ym == now -> LocalDate.now().dayOfMonth
        else -> ym.lengthOfMonth()
    }
}

fun normalizeVietnamese(text: String?): String {
    if (text.isNullOrBlank()) return ""
    val decomposed = java.text.Normalizer.normalize(text, java.text.Normalizer.Form.NFD)
    return decomposed
        .replace(Regex("\\p{InCombiningDiacriticalMarks}+"), "")
        .replace('đ', 'd')
        .replace('Đ', 'D')
        .lowercase(viLocale)
}

/**
 * Evaluates arithmetic money expressions such as "150000 + 25000", "(50000 * 2) - 10000", etc.
 * Mirrors fe/src/features/transaction/moneyExpression.js.
 */
fun evaluateMoneyExpression(expression: String): Long? {
    if (expression.length > 128) return null
    val source = expression
        .replace(Regex("[,._\\s]"), "")
        .replace('×', '*')
        .replace('÷', '/')
        .replace('−', '-')
    if (source.isEmpty()) return null

    val tokens = Regex("\\d+|[()+\\-*/]").findAll(source).map { it.value }.toList()
    if (tokens.isEmpty() || tokens.size > 64 || tokens.joinToString("") != source) return null

    var index = 0

    val parser = object {
        fun expr(): Double? {
            var value = term() ?: return null
            while (index < tokens.size && (tokens[index] == "+" || tokens[index] == "-")) {
                val op = tokens[index++]
                val next = term() ?: return null
                value = if (op == "+") value + next else value - next
                if (!value.isFinite() || abs(value) > 9_007_199_254_740_991.0) return null
            }
            return value
        }

        fun term(): Double? {
            var value = factor() ?: return null
            while (index < tokens.size && (tokens[index] == "*" || tokens[index] == "/")) {
                val op = tokens[index++]
                val next = factor() ?: return null
                if (op == "/" && next == 0.0) return null
                value = if (op == "*") value * next else value / next
                if (!value.isFinite() || abs(value) > 9_007_199_254_740_991.0) return null
            }
            return value
        }

        fun factor(): Double? {
            if (index >= tokens.size) return null
            val token = tokens[index]
            if (token == "+" || token == "-") {
                index++
                val v = factor() ?: return null
                return if (token == "-") -v else v
            }
            if (token == "(") {
                index++
                val v = expr() ?: return null
                if (index >= tokens.size || tokens[index] != ")") return null
                index++
                return v
            }
            if (!token.all { it.isDigit() }) return null
            index++
            return token.toDoubleOrNull()
        }
    }

    val result = parser.expr() ?: return null
    if (index != tokens.size) return null
    val rounded = result.roundToLong()
    return if (abs(result - rounded.toDouble()) < 1e-6) rounded else null
}
