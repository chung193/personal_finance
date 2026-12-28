package com.example.wallet.data.analytics

import com.example.wallet.core.formatMoney
import com.example.wallet.data.model.Transaction
import java.time.YearMonth

enum class AssistantTone { POSITIVE, NEUTRAL, WARNING }

data class AssistantInsight(
    val title: String,
    val detail: String,
    val tone: AssistantTone = AssistantTone.NEUTRAL,
)

data class MonthEvaluation(
    val month: YearMonth,
    val income: Double,
    val expense: Double,
    val net: Double,
    val savingsRate: Double?,
    val label: String,
    val tone: AssistantTone,
)

data class FinanceAssistantReport(
    val periodLabel: String,
    val income: Double,
    val expense: Double,
    val net: Double,
    val savingsRate: Double?,
    val score: Int,
    val grade: String,
    val summary: String,
    val insights: List<AssistantInsight>,
    val months: List<MonthEvaluation>,
    val hasData: Boolean,
)

/**
 * Rule-based personal finance assistant. Evaluates income/expense for the selected
 * month/quarter/year period and produces a health score, plain-language assessment,
 * and actionable suggestions without sending data off-device.
 */
fun financeAssistantReport(
    transactions: List<Transaction>,
    year: Int,
    quarter: Int,
): FinanceAssistantReport {
    val periodLabel = if (quarter == 0) "Năm $year" else "Quý $quarter/$year"
    val firstMonth = if (quarter == 0) 1 else 3 * quarter - 2
    val monthCount = if (quarter == 0) 12 else 3
    val months = List(monthCount) { YearMonth.of(year, firstMonth + it) }
    val monthKeys = months.map { it.toString() }.toSet()

    val valid = transactions.filter {
        it.effectiveType != null &&
            (it.status == null || it.status == "completed") &&
            it.amount > 0 &&
            it.date.take(7) in monthKeys
    }
    val grouped = valid.groupBy { it.date.take(7) }
    val evaluations = months.mapNotNull { month ->
        val items = grouped[month.toString()].orEmpty()
        if (items.isEmpty()) return@mapNotNull null
        val income = items.filter { it.effectiveType == "income" }.sumOf { it.amount }
        val expense = items.filter { it.effectiveType == "expense" }.sumOf { it.amount }
        if (income <= 0 && expense <= 0) return@mapNotNull null
        evaluateMonth(month, income, expense)
    }

    if (evaluations.isEmpty()) {
        return FinanceAssistantReport(
            periodLabel = periodLabel,
            income = 0.0,
            expense = 0.0,
            net = 0.0,
            savingsRate = null,
            score = 0,
            grade = "Chưa đủ dữ liệu",
            summary = "Chưa có giao dịch thu chi trong $periodLabel. Hãy thêm giao dịch để trợ lý đánh giá.",
            insights = emptyList(),
            months = emptyList(),
            hasData = false,
        )
    }

    val income = evaluations.sumOf { it.income }
    val expense = evaluations.sumOf { it.expense }
    val net = income - expense
    val savingsRate = if (income > 0) net / income * 100 else null
    val topCategory = valid
        .filter { it.effectiveType == "expense" }
        .groupBy { it.category?.name ?: "Khác" }
        .map { (name, items) -> Slice(name, items.sumOf { it.amount }) }
        .sortedByDescending { it.amount }
        .firstOrNull()
    val topCategoryShare = if (topCategory != null && expense > 0) {
        topCategory.amount / expense * 100
    } else {
        null
    }
    val deficitMonths = evaluations.filter { it.net < 0 }
    val score = calculateScore(savingsRate, evaluations, topCategoryShare)
    val grade = gradeFor(score)
    val insights = buildInsights(
        evaluations = evaluations,
        income = income,
        expense = expense,
        net = net,
        savingsRate = savingsRate,
        topCategory = topCategory,
        topCategoryShare = topCategoryShare,
        deficitMonths = deficitMonths,
    )

    return FinanceAssistantReport(
        periodLabel = periodLabel,
        income = income,
        expense = expense,
        net = net,
        savingsRate = savingsRate,
        score = score,
        grade = grade,
        summary = buildSummary(income, expense, net, savingsRate, topCategory),
        insights = insights,
        months = evaluations,
        hasData = true,
    )
}

private fun evaluateMonth(month: YearMonth, income: Double, expense: Double): MonthEvaluation {
    val net = income - expense
    val savingsRate = if (income > 0) net / income * 100 else null
    val (label, tone) = when {
        income <= 0 && expense > 0 -> "Chưa ghi thu" to AssistantTone.WARNING
        net < 0 -> "Vượt thu" to AssistantTone.WARNING
        savingsRate != null && savingsRate >= 30 -> "Rất tốt" to AssistantTone.POSITIVE
        savingsRate != null && savingsRate >= 15 -> "Tốt" to AssistantTone.POSITIVE
        savingsRate != null && savingsRate >= 5 -> "Ổn định" to AssistantTone.NEUTRAL
        else -> "Cần chú ý" to AssistantTone.WARNING
    }
    return MonthEvaluation(month, income, expense, net, savingsRate, label, tone)
}

private fun calculateScore(
    savingsRate: Double?,
    months: List<MonthEvaluation>,
    topCategoryShare: Double?,
): Int {
    val savingsScore = when {
        savingsRate == null -> 0.0
        savingsRate >= 50 -> 45.0
        savingsRate >= 30 -> 40.0
        savingsRate >= 20 -> 34.0
        savingsRate >= 10 -> 25.0
        savingsRate >= 0 -> 15.0
        else -> 5.0
    }
    val positiveRatio = months.count { it.net >= 0 } / months.size.toDouble()
    val monthlyScore = positiveRatio * 30.0
    val categoryScore = when {
        topCategoryShare == null -> 15.0
        topCategoryShare <= 30 -> 15.0
        topCategoryShare <= 45 -> 10.0
        topCategoryShare <= 60 -> 5.0
        else -> 0.0
    }
    val trendScore = when {
        months.size < 2 -> 5.0
        else -> {
            val previous = months[months.size - 2].expense
            val latest = months.last().expense
            when {
                previous <= 0 -> 10.0
                latest <= previous * 0.95 -> 10.0
                latest <= previous * 1.10 -> 7.0
                latest <= previous * 1.25 -> 4.0
                else -> 1.0
            }
        }
    }
    return (savingsScore + monthlyScore + categoryScore + trendScore).toInt().coerceIn(0, 100)
}

private fun gradeFor(score: Int): String = when {
    score >= 80 -> "Rất tốt"
    score >= 65 -> "Tốt"
    score >= 50 -> "Ổn định"
    score >= 35 -> "Cần chú ý"
    else -> "Đáng lo ngại"
}

private fun percentText(value: Double): String = "${Math.round(value)}%"

private fun buildSummary(
    income: Double,
    expense: Double,
    net: Double,
    savingsRate: Double?,
    topCategory: Slice?,
): String = when {
    income <= 0 && expense > 0 ->
        "Kỳ này chưa ghi nhận thu nhập nhưng đã chi ${formatMoney(expense)}. Hãy kiểm tra lại giao dịch thu hoặc cân nhắc giảm chi."
    net < 0 ->
        "Chi đang vượt thu ${formatMoney(-net)} (${percentText(kotlin.math.abs(savingsRate ?: 0.0))} thu nhập). Nên rà soát các khoản chi lớn" +
            (topCategory?.let { ", đặc biệt là ${it.name}" } ?: "") + "."
    savingsRate != null && savingsRate >= 30 ->
        "Bạn đang tiết kiệm tốt ${percentText(savingsRate)} thu nhập. Tiếp tục duy trì nhịp chi tiêu hiện tại."
    savingsRate != null && savingsRate >= 15 ->
        "Thu chi khá cân bằng, bạn giữ lại ${percentText(savingsRate)} thu nhập. Có thể tăng thêm khoản tiết kiệm."
    savingsRate != null ->
        "Bạn chỉ giữ lại ${percentText(savingsRate)} thu nhập. Mức chi đang khá sát thu nhập, nên siết lại các khoản không thiết yếu."
    else -> "Chưa đủ dữ liệu để đánh giá thu chi trong kỳ."
}

private fun buildInsights(
    evaluations: List<MonthEvaluation>,
    income: Double,
    expense: Double,
    net: Double,
    savingsRate: Double?,
    topCategory: Slice?,
    topCategoryShare: Double?,
    deficitMonths: List<MonthEvaluation>,
): List<AssistantInsight> {
    val list = mutableListOf<AssistantInsight>()

    list += AssistantInsight(
        title = "Cân đối thu chi",
        detail = "Thu ${formatMoney(income)} · Chi ${formatMoney(expense)} · Còn lại ${formatMoney(net)}.",
        tone = if (net >= 0) AssistantTone.POSITIVE else AssistantTone.WARNING,
    )

    list += when {
        savingsRate == null -> AssistantInsight(
            title = "Tỷ lệ tiết kiệm",
            detail = "Chưa có thu nhập trong kỳ nên chưa tính được tỷ lệ tiết kiệm.",
            tone = AssistantTone.WARNING,
        )
        savingsRate >= 20 -> AssistantInsight(
            title = "Tỷ lệ tiết kiệm",
            detail = "Bạn giữ lại ${percentText(savingsRate)} thu nhập, đạt mục tiêu tiết kiệm từ 20% trở lên.",
            tone = AssistantTone.POSITIVE,
        )
        savingsRate >= 5 -> AssistantInsight(
            title = "Tỷ lệ tiết kiệm",
            detail = "Bạn giữ lại ${percentText(savingsRate)} thu nhập. Nên hướng tới mức 20% để có đệm tài chính tốt hơn.",
            tone = AssistantTone.NEUTRAL,
        )
        savingsRate >= 0 -> AssistantInsight(
            title = "Tỷ lệ tiết kiệm",
            detail = "Bạn chỉ giữ lại ${percentText(savingsRate)} thu nhập, gần như chi hết thu nhập.",
            tone = AssistantTone.WARNING,
        )
        else -> AssistantInsight(
            title = "Tỷ lệ tiết kiệm",
            detail = "Chi vượt thu ${percentText(kotlin.math.abs(savingsRate))} thu nhập trong kỳ.",
            tone = AssistantTone.WARNING,
        )
    }

    val monthSummary = buildString {
        append("${evaluations.size} tháng có dữ liệu")
        val peak = evaluations.maxByOrNull { it.expense }
        if (peak != null && peak.expense > 0) {
            append(", chi nhiều nhất tháng ${peak.month.monthValue} (${formatMoney(peak.expense)})")
        }
        append(".")
    }
    list += if (deficitMonths.isNotEmpty()) {
        val names = deficitMonths.joinToString(", ") { "T${it.month.monthValue}" }
        AssistantInsight(
            title = "Các tháng cần chú ý",
            detail = "Có ${deficitMonths.size} tháng chi vượt thu: $names. $monthSummary",
            tone = AssistantTone.WARNING,
        )
    } else {
        AssistantInsight(
            title = "Diễn biến theo tháng",
            detail = "Tất cả tháng có dữ liệu đều không bị vượt thu. $monthSummary",
            tone = AssistantTone.POSITIVE,
        )
    }

    if (topCategory != null && topCategoryShare != null) {
        list += AssistantInsight(
            title = "Danh mục chi lớn nhất",
            detail = "${topCategory.name} chiếm ${percentText(topCategoryShare)} tổng chi (${formatMoney(topCategory.amount)})." +
                if (topCategoryShare > 40) " Nên đặt hạn mức riêng cho danh mục này." else "",
            tone = if (topCategoryShare > 40) AssistantTone.WARNING else AssistantTone.NEUTRAL,
        )
    }

    if (evaluations.size >= 2) {
        val latest = evaluations.last()
        val previous = evaluations[evaluations.size - 2]
        if (previous.expense > 0 && previous.month.plusMonths(1) == latest.month) {
            val change = (latest.expense - previous.expense) / previous.expense * 100
            val detail = when {
                change > 0 -> "Chi tháng ${latest.month.monthValue} tăng ${percentText(change)} so với tháng ${previous.month.monthValue}."
                change < 0 -> "Chi tháng ${latest.month.monthValue} giảm ${percentText(kotlin.math.abs(change))} so với tháng ${previous.month.monthValue}."
                else -> "Chi tháng ${latest.month.monthValue} giữ nguyên so với tháng ${previous.month.monthValue}."
            }
            list += AssistantInsight(
                title = "Xu hướng chi tiêu",
                detail = detail,
                tone = when {
                    change > 15 -> AssistantTone.WARNING
                    change < -5 -> AssistantTone.POSITIVE
                    else -> AssistantTone.NEUTRAL
                },
            )
        }
    }

    if (income > 0 && savingsRate != null && savingsRate < 20) {
        val target = income * 0.20
        val perMonth = (target - net).coerceAtLeast(0.0) / evaluations.size
        if (perMonth > 0) {
            list += AssistantInsight(
                title = "Gợi ý tiết kiệm",
                detail = "Để đạt mức tiết kiệm 20%, bạn cần để dành thêm ${formatMoney(perMonth)} mỗi tháng.",
                tone = AssistantTone.NEUTRAL,
            )
        }
    }

    return list
}
