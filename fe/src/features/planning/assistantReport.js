import { getTransactionType } from "../analytics/financeAnalytics.js"
import { money } from "./common"

const POSITIVE = "POSITIVE"
const NEUTRAL = "NEUTRAL"
const WARNING = "WARNING"

const percentText = value => `${Math.round(value)}%`

function evaluateMonth(month, income, expense) {
    const net = income - expense
    const savingsRate = income > 0 ? net / income * 100 : null
    let label
    let tone
    if (income <= 0 && expense > 0) {
        label = "Chưa ghi thu"
        tone = WARNING
    } else if (net < 0) {
        label = "Vượt thu"
        tone = WARNING
    } else if (savingsRate != null && savingsRate >= 30) {
        label = "Rất tốt"
        tone = POSITIVE
    } else if (savingsRate != null && savingsRate >= 15) {
        label = "Tốt"
        tone = POSITIVE
    } else if (savingsRate != null && savingsRate >= 5) {
        label = "Ổn định"
        tone = NEUTRAL
    } else {
        label = "Cần chú ý"
        tone = WARNING
    }
    return { month, income, expense, net, savingsRate, label, tone }
}

function calculateScore(savingsRate, months, topCategoryShare) {
    let savingsScore
    if (savingsRate == null) savingsScore = 0
    else if (savingsRate >= 50) savingsScore = 45
    else if (savingsRate >= 30) savingsScore = 40
    else if (savingsRate >= 20) savingsScore = 34
    else if (savingsRate >= 10) savingsScore = 25
    else if (savingsRate >= 0) savingsScore = 15
    else savingsScore = 5

    const positiveRatio = months.filter(month => month.net >= 0).length / months.length
    const monthlyScore = positiveRatio * 30

    let categoryScore
    if (topCategoryShare == null || topCategoryShare <= 30) categoryScore = 15
    else if (topCategoryShare <= 45) categoryScore = 10
    else if (topCategoryShare <= 60) categoryScore = 5
    else categoryScore = 0

    let trendScore
    if (months.length < 2) {
        trendScore = 5
    } else {
        const previous = months[months.length - 2].expense
        const latest = months[months.length - 1].expense
        if (previous <= 0) trendScore = 10
        else if (latest <= previous * 0.95) trendScore = 10
        else if (latest <= previous * 1.10) trendScore = 7
        else if (latest <= previous * 1.25) trendScore = 4
        else trendScore = 1
    }
    return Math.min(100, Math.max(0, Math.trunc(savingsScore + monthlyScore + categoryScore + trendScore)))
}

function gradeFor(score) {
    if (score >= 80) return "Rất tốt"
    if (score >= 65) return "Tốt"
    if (score >= 50) return "Ổn định"
    if (score >= 35) return "Cần chú ý"
    return "Đáng lo ngại"
}

function buildSummary(income, expense, net, savingsRate, topCategory) {
    if (income <= 0 && expense > 0) {
        return `Kỳ này chưa ghi nhận thu nhập nhưng đã chi ${money(expense)}. Hãy kiểm tra lại giao dịch thu hoặc cân nhắc giảm chi.`
    }
    if (net < 0) {
        return `Chi đang vượt thu ${money(-net)} (${percentText(Math.abs(savingsRate ?? 0))} thu nhập). Nên rà soát các khoản chi lớn` +
            (topCategory ? `, đặc biệt là ${topCategory.name}` : "") + "."
    }
    if (savingsRate != null && savingsRate >= 30) {
        return `Bạn đang tiết kiệm tốt ${percentText(savingsRate)} thu nhập. Tiếp tục duy trì nhịp chi tiêu hiện tại.`
    }
    if (savingsRate != null && savingsRate >= 15) {
        return `Thu chi khá cân bằng, bạn giữ lại ${percentText(savingsRate)} thu nhập. Có thể tăng thêm khoản tiết kiệm.`
    }
    if (savingsRate != null) {
        return `Bạn chỉ giữ lại ${percentText(savingsRate)} thu nhập. Mức chi đang khá sát thu nhập, nên siết lại các khoản không thiết yếu.`
    }
    return "Chưa đủ dữ liệu để đánh giá thu chi trong kỳ."
}

function buildInsights(evaluations, income, expense, net, savingsRate, topCategory, topCategoryShare, deficitMonths) {
    const list = []

    list.push({
        title: "Cân đối thu chi",
        detail: `Thu ${money(income)} · Chi ${money(expense)} · Còn lại ${money(net)}.`,
        tone: net >= 0 ? POSITIVE : WARNING,
    })

    if (savingsRate == null) {
        list.push({
            title: "Tỷ lệ tiết kiệm",
            detail: "Chưa có thu nhập trong kỳ nên chưa tính được tỷ lệ tiết kiệm.",
            tone: WARNING,
        })
    } else if (savingsRate >= 20) {
        list.push({
            title: "Tỷ lệ tiết kiệm",
            detail: `Bạn giữ lại ${percentText(savingsRate)} thu nhập, đạt mục tiêu tiết kiệm từ 20% trở lên.`,
            tone: POSITIVE,
        })
    } else if (savingsRate >= 5) {
        list.push({
            title: "Tỷ lệ tiết kiệm",
            detail: `Bạn giữ lại ${percentText(savingsRate)} thu nhập. Nên hướng tới mức 20% để có đệm tài chính tốt hơn.`,
            tone: NEUTRAL,
        })
    } else if (savingsRate >= 0) {
        list.push({
            title: "Tỷ lệ tiết kiệm",
            detail: `Bạn chỉ giữ lại ${percentText(savingsRate)} thu nhập, gần như chi hết thu nhập.`,
            tone: WARNING,
        })
    } else {
        list.push({
            title: "Tỷ lệ tiết kiệm",
            detail: `Chi vượt thu ${percentText(Math.abs(savingsRate))} thu nhập trong kỳ.`,
            tone: WARNING,
        })
    }

    const peak = evaluations.reduce((best, item) => (!best || item.expense > best.expense ? item : best), null)
    let monthSummary = `${evaluations.length} tháng có dữ liệu`
    if (peak && peak.expense > 0) {
        monthSummary += `, chi nhiều nhất tháng ${Number(peak.month.slice(-2))} (${money(peak.expense)})`
    }
    monthSummary += "."
    if (deficitMonths.length > 0) {
        const names = deficitMonths.map(item => `T${Number(item.month.slice(-2))}`).join(", ")
        list.push({
            title: "Các tháng cần chú ý",
            detail: `Có ${deficitMonths.length} tháng chi vượt thu: ${names}. ${monthSummary}`,
            tone: WARNING,
        })
    } else {
        list.push({
            title: "Diễn biến theo tháng",
            detail: `Tất cả tháng có dữ liệu đều không bị vượt thu. ${monthSummary}`,
            tone: POSITIVE,
        })
    }

    if (topCategory != null && topCategoryShare != null) {
        list.push({
            title: "Danh mục chi lớn nhất",
            detail: `${topCategory.name} chiếm ${percentText(topCategoryShare)} tổng chi (${money(topCategory.amount)}).` +
                (topCategoryShare > 40 ? " Nên đặt hạn mức riêng cho danh mục này." : ""),
            tone: topCategoryShare > 40 ? WARNING : NEUTRAL,
        })
    }

    if (evaluations.length >= 2) {
        const latest = evaluations[evaluations.length - 1]
        const previous = evaluations[evaluations.length - 2]
        const latestIndex = Number(latest.month.slice(0, 4)) * 12 + Number(latest.month.slice(-2))
        const previousIndex = Number(previous.month.slice(0, 4)) * 12 + Number(previous.month.slice(-2))
        if (previous.expense > 0 && previousIndex + 1 === latestIndex) {
            const change = (latest.expense - previous.expense) / previous.expense * 100
            const detail = change > 0
                ? `Chi tháng ${Number(latest.month.slice(-2))} tăng ${percentText(change)} so với tháng ${Number(previous.month.slice(-2))}.`
                : change < 0
                    ? `Chi tháng ${Number(latest.month.slice(-2))} giảm ${percentText(Math.abs(change))} so với tháng ${Number(previous.month.slice(-2))}.`
                    : `Chi tháng ${Number(latest.month.slice(-2))} giữ nguyên so với tháng ${Number(previous.month.slice(-2))}.`
            list.push({
                title: "Xu hướng chi tiêu",
                detail,
                tone: change > 15 ? WARNING : change < -5 ? POSITIVE : NEUTRAL,
            })
        }
    }

    if (income > 0 && savingsRate != null && savingsRate < 20) {
        const target = income * 0.20
        const perMonth = Math.max(0, target - net) / evaluations.length
        if (perMonth > 0) {
            list.push({
                title: "Gợi ý tiết kiệm",
                detail: `Để đạt mức tiết kiệm 20%, bạn cần để dành thêm ${money(perMonth)} mỗi tháng.`,
                tone: NEUTRAL,
            })
        }
    }

    return list
}

/**
 * Rule-based personal finance assistant. Evaluates income/expense for the selected
 * quarter/year period and produces a health score, plain-language assessment,
 * and actionable suggestions without sending data off-client.
 */
export function financeAssistantReport(transactions, year, quarter) {
    const periodLabel = quarter === 0 ? `Năm ${year}` : `Quý ${quarter}/${year}`
    const firstMonth = quarter === 0 ? 1 : 3 * quarter - 2
    const monthCount = quarter === 0 ? 12 : 3
    const months = Array.from({ length: monthCount }, (_, i) =>
        `${year}-${String(firstMonth + i).padStart(2, "0")}`)
    const monthKeys = new Set(months)

    const valid = transactions.filter(item => {
        const type = getTransactionType(item)
        const amount = Number(item.amount)
        return type != null &&
            (!item.status || item.status === "completed") &&
            Number.isFinite(amount) && amount > 0 &&
            monthKeys.has(item.date?.slice(0, 7))
    })
    const grouped = new Map()
    for (const item of valid) {
        const key = item.date.slice(0, 7)
        grouped.set(key, [...(grouped.get(key) ?? []), item])
    }
    const evaluations = months.flatMap(month => {
        const items = grouped.get(month) ?? []
        if (!items.length) return []
        const income = items.filter(item => getTransactionType(item) === "income")
            .reduce((sum, item) => sum + Number(item.amount), 0)
        const expense = items.filter(item => getTransactionType(item) === "expense")
            .reduce((sum, item) => sum + Number(item.amount), 0)
        if (income <= 0 && expense <= 0) return []
        return [evaluateMonth(month, income, expense)]
    })

    if (!evaluations.length) {
        return {
            periodLabel,
            income: 0,
            expense: 0,
            net: 0,
            savingsRate: null,
            score: 0,
            grade: "Chưa đủ dữ liệu",
            summary: `Chưa có giao dịch thu chi trong ${periodLabel}. Hãy thêm giao dịch để trợ lý đánh giá.`,
            insights: [],
            months: [],
            hasData: false,
        }
    }

    const income = evaluations.reduce((sum, item) => sum + item.income, 0)
    const expense = evaluations.reduce((sum, item) => sum + item.expense, 0)
    const net = income - expense
    const savingsRate = income > 0 ? net / income * 100 : null
    const categoryTotals = new Map()
    for (const item of valid) {
        if (getTransactionType(item) !== "expense") continue
        const name = item.category?.name || "Khác"
        categoryTotals.set(name, (categoryTotals.get(name) ?? 0) + Number(item.amount))
    }
    const topCategory = Array.from(categoryTotals, ([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount)[0] ?? null
    const topCategoryShare = topCategory != null && expense > 0
        ? topCategory.amount / expense * 100
        : null
    const deficitMonths = evaluations.filter(item => item.net < 0)
    const score = calculateScore(savingsRate, evaluations, topCategoryShare)
    const grade = gradeFor(score)
    const insights = buildInsights(
        evaluations, income, expense, net, savingsRate,
        topCategory, topCategoryShare, deficitMonths,
    )

    return {
        periodLabel,
        income,
        expense,
        net,
        savingsRate,
        score,
        grade,
        summary: buildSummary(income, expense, net, savingsRate, topCategory),
        insights,
        months: evaluations,
        hasData: true,
    }
}
