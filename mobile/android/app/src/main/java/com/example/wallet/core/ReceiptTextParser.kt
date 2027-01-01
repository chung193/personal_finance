package com.example.wallet.core

import java.time.LocalDate
import java.time.format.DateTimeFormatter

data class ReceiptFields(
    val amount: Long?,
    val date: String?,
    val merchant: String?,
    val items: List<ReceiptLineItem>,
    val cash: Boolean,
)

data class ReceiptLineItem(val description: String, val amount: Long)

fun parseReceiptText(text: String): ReceiptFields {
    val lines = text.lineSequence().map(String::trim).filter(String::isNotEmpty).toList()
    val totalWords = listOf("tong", "thanh tien", "total", "grand total", "amount due", "can tra", "thanh toan", "phai tra")
    val amountPattern = Regex("""(?:^|\s|:)(\d{1,3}(?:[.,]\s?\d{3})+|\d{4,})\s*(?:vnd|vnđ|đ|d|đồng)?$""", RegexOption.IGNORE_CASE)
    val candidates = lines.filterNot { line ->
        Regex("\\d{1,2}[./-]\\d{1,2}[./-]\\d{2,4}").containsMatchIn(line)
    }.flatMap { line ->
        amountPattern.findAll(line).mapNotNull { match ->
            val digits = match.groupValues[1].filter(Char::isDigit)
            digits.toLongOrNull()?.takeIf { it >= 1_000L }?.let { line to it }
        }.toList()
    }
    val totalLine = candidates.lastOrNull { (line, _) ->
        val normalized = normalizeVietnamese(line).lowercase()
        totalWords.any { normalized.startsWith(it) }
    }

    val nonItemWords = listOf(
        "tong cong", "thanh tien", "total", "amount due", "can tra", "thanh toan", "subtotal",
        "tax", "vat", "thue", "giam gia", "discount", "tien khach", "tien mat", "tien thua",
        "cash", "change", "invoice", "hoa don", "ma so thue", "dien thoai", "phone", "hotline",
        "so hd", "ma hd", "sdt", "dt:", "dt ", "wifi", "tien thoi", "tel:", "mst:",
    )
    val items = candidates.takeWhile { it != totalLine }.mapNotNull { (line, itemAmount) ->
        val normalized = normalizeVietnamese(line).lowercase()
        if (nonItemWords.any { normalized.contains(it) }) return@mapNotNull null
        val description = line.replace(amountPattern, "").trim()
            .replace(Regex("""\s+\d+(?:\s+[xX]?\s*[\d.,]+)?$"""), "")
            .replace(Regex("^\\s*\\d+\\s*[xX]?\\s*"), "")
            .replace(Regex("[|:;·•]+"), " ")
            .trim()
            .take(80)
        if (description.count(Char::isLetter) < 3 || itemAmount < 1_000L) null
        else ReceiptLineItem(description, itemAmount)
    }

    val date = Regex("(?<!\\d)(\\d{1,2})[./-](\\d{1,2})[./-](\\d{4})(?!\\d)")
        .findAll(text).mapNotNull { match ->
            runCatching {
                LocalDate.of(
                    match.groupValues[3].toInt(),
                    match.groupValues[2].toInt(),
                    match.groupValues[1].toInt(),
                ).format(DateTimeFormatter.ISO_LOCAL_DATE)
            }.getOrNull()
        }.firstOrNull()

    val merchant = lines.firstOrNull { line ->
        line.any(Char::isLetter) && normalizeVietnamese(line).count(Char::isLetter) >= 3
    }?.take(80)

    return ReceiptFields(totalLine?.second, date, merchant, items,
        lines.any { Regex("""\b(tien mat|cash)\b""").containsMatchIn(normalizeVietnamese(it)) })
}
