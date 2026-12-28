package com.example.wallet.core

import com.example.wallet.data.model.AutoFillDraft
import java.time.LocalDate
import java.util.UUID

/**
 * Recognises balance-change notifications from MoMo, ZaloPay and Vietnamese banking apps.
 * The parser only returns a draft when it finds a concrete money amount and a transaction cue,
 * so normal promotional notifications or plain balance snapshots are ignored.
 */
object BankNotificationParser {

    private val knownFinancePackages = setOf(
        "com.mservice.momotransfer",
        "com.vietcombank.mobilebanking",
        "com.vietcombank.vcbdigibank",
        "com.bidv.smartbanking",
        "com.vidbh.bidvsmartbanking",
        "vn.com.techcombank.bb.app",
        "com.techcombank.bb.app",
        "vn.vietinbank.ipay",
        "com.vietinbank.ipay",
        "com.mbmobile",
        "vn.mbbank.mobilebanking",
        "vn.acb.acbonemobile",
        "com.acb.acbonemobile",
        "com.vpbank.vpbankonline",
        "vn.vpbank.vpbankonline",
        "com.tpbank.efinance",
        "com.tpbank.mobilebanking",
        "com.sacombank.mobilebanking",
        "vn.sacombank.mobilebanking",
        "com.vib.vibmobile",
        "com.shb.mobilebanking",
        "com.agribank.mobilebanking",
        "com.hdbank.mobile",
        "com.msb.mobilebanking",
        "com.ocb.mobilebanking",
        "com.lpbank.mobilebanking",
        "com.seabank.seabankmobile",
        "com.eximbank.mobilebanking",
        "com.ncb.mobilebanking",
        "com.bvbank.mobile",
    )

    private val packageKeywords = listOf(
        "momo", "zalopay", "vnpay", "wallet", "bank", "banking", "techcombank",
        "vietcombank", "bidv", "vietinbank", "agribank", "sacombank", "tpbank",
        "vpbank", "hdbank", "shb", "vib", "acb", "msb", "ocb", "seabank",
        "eximbank", "lpbank",
    )

    private val labelKeywords = listOf(
        "momo", "zalopay", "zalo pay", "vnpay", "viettel money",
        "shopee pay", "shopeepay", "ngan hang", "bank", "banking",
        "vietcombank", "vcb", "bidv", "techcombank", "tcb", "vietinbank",
        "vietin bank", "mb bank", "mbbank", "acb", "vpbank", "tpbank",
        "sacombank", "vib", "shb", "agribank", "hdbank", "msb", "lpbank",
        "lienvietpostbank", "ocb", "seabank", "eximbank", "ncb", "bvbank",
        "bac a bank", "kienlongbank", "vietbank", "cake", "ubank", "tnh",
        "fe credit", "home credit", "mcredit", "hd saison", "kredivo", "fundiin",
    )

    private val incomePhrases = listOf(
        "nhan duoc", "da nhan", "ban nhan", "nhan tien", "nhan luong",
        "tien vao", "so du tang", "duoc cong", "da cong", "cong tien",
        "ghi co", "hoan tien", "hoan lai", "cashback", "thu nhap",
        "nap tien vao", "chuyen den", "chuyen tien den", "chuyen khoan den",
        "chuyen khoan toi", "chuyen vao", "received",
        "credited", "deposit", "refund",
    )

    private val expensePhrases = listOf(
        "da tru", "bi tru", "tru tien", "tru vao", "tru tai khoan",
        "ghi no", "thanh toan", "da thanh toan", "chuyen di",
        "chuyen khoan", "chuyen tien di", "mua hang", "mua", "rut tien",
        "rut", "so du giam", "bi giam", "chi tieu", "paid", "payment",
        "debited", "withdraw", "purchase", "nap tien", "nap thanh cong",
    )

    private val strongIncomePhrases = listOf(
        "nhan duoc", "da nhan", "ban nhan", "nhan tien", "nhan luong",
        "tien vao", "so du tang", "duoc cong", "da cong", "cong tien",
        "ghi co", "hoan tien", "hoan lai", "cashback", "thu nhap",
        "nap tien vao", "chuyen den", "chuyen tien den", "chuyen khoan den",
        "chuyen khoan toi", "chuyen vao", "received", "credited", "deposit", "refund",
    )

    private val strongExpensePhrases = listOf(
        "da tru", "bi tru", "tru tien", "tru vao", "tru tai khoan",
        "ghi no", "thanh toan", "da thanh toan", "chuyen di",
        "chuyen tien di", "mua hang", "rut tien", "so du giam", "bi giam",
        "chi tieu", "paid", "payment", "debited", "withdraw", "purchase",
    )

    private val transactionKeywords = listOf(
        "bien dong", "giao dich", "thanh toan", "chuyen", "nhan", "tru",
        "cong", "ps", "ghi co", "ghi no", "mua", "rut", "nap", "hoan",
        "payment", "transaction", "received", "paid",
    )

    private val strongTransactionPhrases = listOf(
        "bien dong so du", "giao dich thanh cong", "thanh toan thanh cong",
        "ban da thanh toan", "ban vua thanh toan", "da thanh toan",
        "ban nhan duoc", "da nhan duoc", "chuyen thanh cong",
        "chuyen tien thanh cong", "da tru", "da cong", "ghi co", "ghi no", "ps",
    )

    private val promoPhrases = listOf(
        "uu dai", "khuyen mai", "voucher", "ma giam", "giam gia", "qua tang",
        "trien khai", "mo the", "vay tien", "lai suat", "tich diem",
        "tich luy", "gioi thieu", "dang ky", "su kien", "chuc mung",
        "co hoi", "nhan ngay", "dang nhap", "combo", "mien phi",
    )

    private val balanceKeywords = Regex(
        """(?:^|[^a-z])(?:so du|sd|balance|con lai|kha dung)\b[^0-9+\-]{0,20}$"""
    )
    private val nonAmountBefore = Regex(
        """(?:^|[^a-z])(?:tk|stk|tai khoan|account|ref|ma gd|ma giao dich|otp|ma otp|hotline|sdt|so dien thoai|dien thoai)\s*[:#-]?\s*$"""
    )
    private val nonAmountAfter = Regex("""^\s*(?:la\s+)?(?:ma gd|ma giao dich|ref|otp)\b""")
    private val datePattern = Regex("""\d{1,4}[/-]\d{1,2}[/-]\d{1,4}""")
    private val timePattern = Regex("""\d{1,2}:\d{2}(?::\d{2})?""")
    private val spaceGroupPattern = Regex("""(?<=\d)\s+(?=\d{3}(?!\d))""")
    private val amountRegex = Regex(
        """(?<![\p{L}\d])([+-])?\s*(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(vnd|dong|d|k|nghin|ngan|tr|trieu)?(?![\p{L}\d]|[.,]\d)"""
    )
    private val ndRegex = Regex(
        """(?iu)(?:^|[|;,\n.])\s*(?:ND|Nội dung|Noi dung)\s*[:\-]\s*(.+?)(?=\s*(?:\||;|\n|\bSD\b|\bSố dư\b|\bSo du\b|$))"""
    )
    private val noteCutoffMarkers = listOf(
        "số dư", "so du", "mã giao dịch", "ma giao dich", "mã gd", "ma gd",
        "mã tham chiếu", "ma tham chieu", "số tham chiếu", "so tham chieu",
        "hotline",
    )

    fun isFinanceNotificationApp(packageName: String, appLabel: String): Boolean {
        val pkg = packageName.lowercase()
        if (pkg in knownFinancePackages) return true
        val pkgTokens = pkg.replace(Regex("[^a-z0-9]+"), " ").trim().split(" ").filter { it.isNotEmpty() }
        if (packageKeywords.any { keyword ->
                if (' ' in keyword) {
                    " $keyword " in " ${pkgTokens.joinToString(" ")} "
                } else {
                    pkgTokens.any { token ->
                        token == keyword || (keyword.length >= 4 && (token.startsWith(keyword) || token.contains(keyword)))
                    }
                }
            }
        ) return true
        val labelTokens = " " + normalizeVietnamese(appLabel).replace(Regex("[^a-z0-9]+"), " ").trim() + " "
        return labelKeywords.any { " $it " in labelTokens }
    }

    fun parse(
        packageName: String,
        appName: String,
        title: String,
        text: String,
        date: LocalDate = LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh")),
        nowMillis: Long = System.currentTimeMillis(),
    ): AutoFillDraft? {
        val raw = listOf(title.trim(), text.trim())
            .filter { it.isNotEmpty() }
            .distinct()
            .joinToString("\n")
        if (raw.isBlank()) return null
        val normalized = normalizeVietnamese(raw).replace(spaceGroupPattern, "")
        val tokenText = tokenize(normalized)
        if (tokenText.isBlank()) return null

        val hasStrongTransaction = strongTransactionPhrases.any { it in tokenText }
        if (promoPhrases.any { it in tokenText } && !hasStrongTransaction) return null

        val incomeHits = incomePhrases.count { it in tokenText }
        val expenseHits = expensePhrases.count { it in tokenText }
        val hasStrongIncome = strongIncomePhrases.any { it in tokenText }
        val hasStrongExpense = strongExpensePhrases.any { it in tokenText }
        val hasDirectionPhrase = incomeHits > 0 || expenseHits > 0
        val hasTransactionKeyword = transactionKeywords.any { it in tokenText }

        val excludedSpans = buildList {
            datePattern.findAll(normalized).forEach { add(it.range) }
            timePattern.findAll(normalized).forEach { add(it.range) }
        }

        val candidates = buildList {
            amountRegex.findAll(normalized).forEach { match ->
                val start = match.range.first
                val end = match.range.last + 1
                if (excludedSpans.any { start <= it.last && end >= it.first }) return@forEach
                val sign = when (match.groupValues[1]) {
                    "-" -> -1
                    "+" -> 1
                    else -> 0
                }
                val rawNumber = match.groupValues[2]
                val unit = match.groupValues[3]
                val digits = rawNumber.filter(Char::isDigit)
                if (digits.isEmpty()) return@forEach
                val hasGrouping = rawNumber.any { it == '.' || it == ',' }
                val hasCurrency = unit.isNotBlank()
                val multiplier = when (unit) {
                    "k", "nghin", "ngan" -> 1_000L
                    "tr", "trieu" -> 1_000_000L
                    else -> 1L
                }
                val value = runCatching {
                    Math.multiplyExact(rawNumber.replace(".", "").replace(",", "").toLong(), multiplier)
                }.getOrNull() ?: return@forEach
                if (value <= 0L || value < 1_000L) return@forEach
                if (!hasGrouping && !hasCurrency && sign == 0) {
                    if (value < 10_000L) return@forEach
                    if (digits.length >= 10) return@forEach
                }

                val before = normalized.substring(maxOf(0, start - 28), start)
                val after = normalized.substring(end, minOf(normalized.length, end + 20))
                val beforeForContext = before.replace(
                    Regex("""bien dong so du\s*[:=-]?\s*$"""), " "
                )
                if (balanceKeywords.containsMatchIn(beforeForContext)) return@forEach
                if (Regex("""^\s*\(?\s*(?:so du|sd|balance)\b""").containsMatchIn(after)) return@forEach
                if (nonAmountBefore.containsMatchIn(before)) return@forEach
                if (nonAmountAfter.containsMatchIn(after)) return@forEach

                val context = tokenize(before + " " + after)
                var score = 0
                if (sign != 0) score += 5
                if (hasCurrency) score += 4
                if (hasGrouping) score += 3
                if (transactionKeywords.any { it in context }) score += 3
                if (hasStrongTransaction) score += 1
                add(Candidate(value, sign, score, start, end))
            }
        }

        val chosen = candidates.maxWithOrNull(
            compareBy<Candidate> { it.score }.thenBy { it.value }
        ) ?: return null

        val hasSignedAmount = chosen.sign != 0
        val hasCue = hasDirectionPhrase || hasSignedAmount || hasTransactionKeyword || hasStrongTransaction
        if (!hasCue) return null

        val type = when {
            chosen.sign < 0 -> "expense"
            chosen.sign > 0 -> "income"
            hasStrongIncome && !hasStrongExpense -> "income"
            hasStrongExpense && !hasStrongIncome -> "expense"
            incomeHits > expenseHits -> "income"
            expenseHits > incomeHits -> "expense"
            else -> "expense"
        }

        val note = extractNote(title, text, raw)
        return AutoFillDraft(
            id = UUID.randomUUID().toString(),
            packageName = packageName,
            appName = appName.ifBlank { packageName },
            amount = chosen.value,
            type = type,
            note = note,
            date = date.toString(),
            createdAt = nowMillis,
        )
    }

    private fun tokenize(text: String): String {
        val cleaned = text.replace(Regex("[^a-z0-9]+"), " ").trim()
        return if (cleaned.isEmpty()) "" else " $cleaned "
    }

    private fun extractNote(title: String, text: String, raw: String): String {
        val nd = ndRegex.find(raw)?.groupValues?.getOrNull(1)?.trim()
        val base = nd?.takeIf { it.isNotBlank() }
            ?: text.trim().takeIf { it.isNotBlank() }
            ?: title.trim()
        val cleaned = stripTrailingBalanceAndReference(base)
        return cleaned
            .replace(Regex("\\s+"), " ")
            .trim()
            .take(180)
    }

    private fun stripTrailingBalanceAndReference(source: String): String {
        val lower = source.lowercase()
        val cutoff = noteCutoffMarkers
            .map { marker -> lower.indexOf(marker) }
            .filter { it > 0 }
            .minOrNull()
            ?: return source
        val prefix = source.substring(0, cutoff).trim().trimEnd('.', ';', ',', '|', '-')
        return prefix.takeIf { it.length >= 3 } ?: source
    }

    private data class Candidate(
        val value: Long,
        val sign: Int,
        val score: Int,
        val start: Int,
        val end: Int,
    )
}
