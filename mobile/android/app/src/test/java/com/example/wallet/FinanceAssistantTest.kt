package com.example.wallet

import com.example.wallet.data.analytics.AssistantTone
import com.example.wallet.data.analytics.financeAssistantReport
import com.example.wallet.data.model.CategoryRef
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.WalletRef
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class FinanceAssistantTest {

    @Test
    fun yearlyEvaluationProducesScoreInsightsAndMonthlyBreakdown() {
        val report = financeAssistantReport(
            listOf(
                tx(1, "2026-01-10", 20_000_000.0, "income", "Lương"),
                tx(2, "2026-01-15", 10_000_000.0, "expense", "Ăn uống"),
                tx(3, "2026-02-10", 20_000_000.0, "income", "Lương"),
                tx(4, "2026-02-15", 15_000_000.0, "expense", "Ăn uống"),
                tx(5, "2026-03-05", 5_000_000.0, "expense", "Ăn uống"),
                // Excluded rows: transfer, pending, other year.
                tx(6, "2026-03-06", 99_000_000.0, "expense", "Chuyển", subtype = "transfer"),
                tx(7, "2026-03-07", 99_000_000.0, "income", "Lương", status = "pending"),
                tx(8, "2025-12-31", 99_000_000.0, "expense", "Ăn uống"),
            ),
            2026,
            0,
        )

        assertTrue(report.hasData)
        assertEquals("Năm 2026", report.periodLabel)
        assertEquals(40_000_000.0, report.income, 0.01)
        assertEquals(30_000_000.0, report.expense, 0.01)
        assertEquals(10_000_000.0, report.net, 0.01)
        assertEquals(25.0, report.savingsRate!!, 0.01)
        assertEquals(3, report.months.size)
        assertEquals("Rất tốt", report.months[0].label)
        assertEquals(AssistantTone.WARNING, report.months[2].tone)
        assertTrue(report.summary.contains("25%"))
        assertEquals("Ổn định", report.grade)
        assertTrue(report.insights.any { it.title == "Các tháng cần chú ý" })
        assertTrue(report.insights.any { it.title == "Danh mục chi lớn nhất" && it.detail.contains("Ăn uống") })
        assertTrue(report.insights.any { it.title == "Xu hướng chi tiêu" && it.detail.contains("giảm") })
    }

    @Test
    fun quarterEvaluationOnlyIncludesSelectedMonths() {
        val report = financeAssistantReport(
            listOf(
                tx(1, "2026-03-10", 10_000_000.0, "income", "Lương"),
                tx(2, "2026-04-10", 5_000_000.0, "expense", "Ăn uống"),
            ),
            2026,
            1,
        )

        assertEquals("Quý 1/2026", report.periodLabel)
        assertEquals(10_000_000.0, report.income, 0.01)
        assertEquals(0.0, report.expense, 0.01)
        assertEquals(1, report.months.size)
        assertEquals("2026-03", report.months.single().month.toString())
        assertEquals(AssistantTone.POSITIVE, report.insights.first().tone)
    }

    @Test
    fun emptyPeriodReturnsNoDataReport() {
        val report = financeAssistantReport(
            listOf(tx(1, "2025-01-10", 100_000.0, "expense", "Ăn uống")),
            2026,
            0,
        )

        assertFalse(report.hasData)
        assertEquals(0, report.score)
        assertEquals("Chưa đủ dữ liệu", report.grade)
        assertTrue(report.months.isEmpty())
        assertTrue(report.insights.isEmpty())
        assertTrue(report.summary.contains("Năm 2026"))
    }

    @Test
    fun expenseOnlyPeriodFlagsMissingIncome() {
        val report = financeAssistantReport(
            listOf(tx(1, "2026-05-10", 2_000_000.0, "expense", "Ăn uống")),
            2026,
            0,
        )

        assertTrue(report.hasData)
        assertEquals(null, report.savingsRate)
        assertEquals(-2_000_000.0, report.net, 0.01)
        assertEquals("Chưa ghi thu", report.months.single().label)
        assertNotNull(report.insights.firstOrNull { it.title == "Tỷ lệ tiết kiệm" })
        assertTrue(report.summary.contains("chưa ghi nhận thu nhập"))
    }

    private fun tx(
        id: Long,
        date: String,
        amount: Double,
        categoryType: String,
        categoryName: String,
        status: String? = null,
        subtype: String? = null,
    ) = Transaction(
        id = id,
        note = "test",
        date = date,
        amount = amount,
        status = status,
        loanType = null,
        loanTransactionId = null,
        walletId = 1L,
        relatedWalletId = null,
        transactionSubtype = subtype,
        transferGroupId = null,
        transferDirection = null,
        categoryId = 1L,
        eventId = null,
        wallet = WalletRef(1L, "Ví", "wallet", "cash"),
        relatedWallet = null,
        category = CategoryRef(1L, categoryName, categoryType, "tag"),
        event = null,
    )
}
