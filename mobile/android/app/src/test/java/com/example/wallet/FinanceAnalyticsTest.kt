package com.example.wallet

import com.example.wallet.core.evaluateMoneyExpression
import com.example.wallet.core.quickExpense
import com.example.wallet.core.quickHints
import com.example.wallet.core.parseReceiptText
import com.example.wallet.core.spokenExpense
import com.example.wallet.data.model.Event
import com.example.wallet.data.analytics.FinanceAnalytics
import com.example.wallet.data.model.Category
import com.example.wallet.data.model.CategoryRef
import com.example.wallet.data.model.SalaryInput
import com.example.wallet.data.model.SplitEvent
import com.example.wallet.data.model.SplitExpense
import com.example.wallet.data.model.SplitMember
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.Wallet
import com.example.wallet.data.model.WalletBalance
import com.example.wallet.data.model.WalletRef
import com.example.wallet.ui.WalletUiState
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class FinanceAnalyticsTest {
    @Test
    fun voiceEntryAcceptsNaturalWordOrder() {
        val categories = listOf(Category(1, "Ăn uống", "expense", "", null), Category(2, "Lương", "income", "", null))
        val cash = Wallet(1, "Tiền mặt", "", "cash", null, 0.0, true)
        val event = Event(2, "Đà Lạt", null, null, null, false)
        for (text in listOf("Ăn trưa năm mươi nghìn", "chi 50.000 đồng ăn trưa", "ăn trưa 50k", "năm mươi ngàn ăn trưa")) {
            val item = spokenExpense(text, categories)!!
            assertEquals(50000L, item.amount)
            assertEquals(categories[0], item.category)
        }
        val item = spokenExpense("Chi tám mươi nghìn ăn trưa Đà Lạt Tiền mặt", categories, listOf(cash), listOf(event))!!
        assertEquals(80000L, item.amount)
        assertEquals(cash, item.wallet)
        assertEquals(event, item.event)
        assertEquals(categories[1], spokenExpense("Thu hai triệu lương", categories)!!.category)
        assertEquals(2500000L, spokenExpense("Thu hai triệu rưỡi lương", categories)!!.amount)
    }

    @Test
    fun splitReceiptUsesLineTotals() {
        val receipt = parseReceiptText("""
            QUÁN CƠM NHÀ
            ĐT: 028 3812 3456
            HÓA ĐƠN THANH TOÁN
            Bàn 05   19/10/2026 19:42
            Cơm tấm sườn bì 2 100.000
            Canh chua cá lóc 1 45.000
            Rau muống xào tỏi 1 30.000
            Trà đá 2 10.000
            TỔNG CỘNG 185.000đ
            Tiền mặt 200.000
            Tiền thối 15.000
            Wifi: QuanComNha - MK: 88888888
        """.trimIndent())
        assertEquals(185000L, receipt.amount)
        assertEquals("2026-10-19", receipt.date)
        assertTrue(receipt.cash)
        assertEquals(listOf(100000L, 45000L, 30000L, 10000L), receipt.items.map { it.amount })
        val categories = listOf("Ăn uống", "Đồ uống").mapIndexed { i, name -> Category(i.toLong(), name, "expense", "", null) }
        assertEquals(listOf(0L, 0L, 0L, 1L), receipt.items.map {
            quickHints(it.description, categories, emptyList()).matches.single().id
        })
    }

    @Test
    fun partialCategoryAndActiveEvent() {
        val category = Category(1, "Ăn uống", "expense", "", null)
        val categories = listOf(category)
        val event = Event(2, "Đà Lạt", null, null, null, false)
        assertEquals(category, quickHints("an u", categories, emptyList()).matches.single())
        for (input in listOf("50000 an u da lat", "an u da lat 50000", "50k an u da lat")) {
            val parsed = quickExpense(input, categories, events = listOf(event))!!
            assertEquals(50000L, parsed.amount)
            assertEquals(category, parsed.category)
            assertEquals(event, parsed.event)
        }
        assertNull(quickExpense("50000 cafe", categories)!!.event)
        assertNull(quickExpense("50000 da lat", categories, events = listOf(event.copy(isCompleted = true)))!!.event)
    }

    @Test
    fun currentWalletBalanceOnlyCountsIncludedWalletsAfterLoading() {
        val state = WalletUiState(walletBalances = listOf(
            WalletBalance(1, "Cash", "cash", true, 100000.0),
            WalletBalance(2, "Bank", "bank", false, 500000.0),
            WalletBalance(3, "Card", "credit_card", true, -30000.0),
        ))
        assertNull(state.currentWalletBalance)
        assertEquals(70000.0, state.copy(walletBalancesLoaded = true).currentWalletBalance!!, 0.0)
    }

    @Test
    fun quickEntryAndQuarterlyReport() {
        val category = Category(1, "Cà phê / Trà sữa", "expense", "", null)
        val parsed = com.example.wallet.core.quickExpense("50k cafe", listOf(category))!!
        assertEquals(50000L, parsed.amount)
        assertEquals(category, parsed.category)
        assertEquals("50k cafe", parsed.note)
        assertNull(com.example.wallet.core.quickExpense("0k cafe", emptyList()))
        val wallet = Wallet(1, "Bank", "", "bank", null, 0.0, true)
        val item = tx(1, wallet, "2026-04-01", 50000.0, "expense")
        val report = com.example.wallet.data.analytics.periodReport(
            listOf(item, item.copy(status = "pending"), item.copy(date = "2026-03-31"),
                item.copy(transactionSubtype = "transfer")), 2026, 2, "expense")
        val family = com.example.wallet.data.analytics.periodReport(listOf(
            item.copy(familyMemberId = 5, familyMemberName = "An"),
            item.copy(id = 2, familyMemberId = 6, familyMemberName = "An", categoryId = 99),
        ), 2026, 2, "expense")
        assertEquals(2, family.members.size)
        assertEquals(100000.0, family.categories.single().amount, 0.01)
        assertEquals(100000.0, family.wallets.single().amount, 0.01)
        assertEquals(3, report.months.size)
        assertEquals(50000.0, report.wallets.single().amount, 0.01)
        assertEquals(50000.0, report.categories.single().amount, 0.01)
    }


    @Test
    fun evaluateMoneyExpression_handlesArithmeticAndUnicodeOperators() {
        assertEquals(175_000L, evaluateMoneyExpression("150000 + 25000"))
        assertEquals(90_000L, evaluateMoneyExpression("(50000 * 2) - 10000"))
        assertEquals(60_000L, evaluateMoneyExpression("30,000 × 2"))
        assertEquals(50_000L, evaluateMoneyExpression("100000 ÷ 2"))
        assertEquals(40_000L, evaluateMoneyExpression("50000 − 10000"))
        assertNull(evaluateMoneyExpression("100 / 0"))
        assertNull(evaluateMoneyExpression("100 / 3"))
        assertNull(evaluateMoneyExpression("abc"))
    }

    @Test
    fun walletSummariesAndRunningBalances_areComputedAccurately() {
        val cash = Wallet(
            id = 1L,
            name = "Tiền mặt",
            icon = "wallet",
            walletType = "cash",
            creditLimit = null,
            amount = 800_000.0, // opening 1_000_000 + transfer_out(-200_000)
            includeInTotal = true,
        )
        val bank = Wallet(
            id = 2L,
            name = "VCB",
            icon = "vietcom-logo",
            walletType = "bank",
            creditLimit = null,
            amount = 2_200_000.0, // opening 2_000_000 + transfer_in(+200_000)
            includeInTotal = true,
        )

        val tx1 = tx(id = 1L, wallet = cash, date = "2026-04-01", amount = 50_000.0, categoryType = "expense")
        val tx2 = transfer(id = 2L, wallet = cash, related = bank, date = "2026-04-02", amount = 200_000.0, direction = "out")
        val tx3 = transfer(id = 3L, wallet = bank, related = cash, date = "2026-04-02", amount = 200_000.0, direction = "in")
        val tx4 = tx(id = 4L, wallet = bank, date = "2026-04-03", amount = 500_000.0, categoryType = "income")

        val all = listOf(tx1, tx2, tx3, tx4)
        val summaries = FinanceAnalytics.getWalletBalanceSummaries(listOf(cash, bank), all)

        val cashSummary = summaries.first { it.wallet.id == 1L }
        assertEquals(1_000_000.0, cashSummary.initialAmount, 0.01)
        assertEquals(-200_000.0, cashSummary.transferNetAmount, 0.01)
        assertEquals(750_000.0, cashSummary.currentBalance, 0.01)

        val bankSummary = summaries.first { it.wallet.id == 2L }
        assertEquals(2_000_000.0, bankSummary.initialAmount, 0.01)
        assertEquals(200_000.0, bankSummary.transferNetAmount, 0.01)
        assertEquals(2_700_000.0, bankSummary.currentBalance, 0.01)

        val withBalances = FinanceAnalytics.attachBalancesAfterTransactions(all, listOf(cash, bank), all)
        assertEquals(950_000.0, withBalances.first { it.id == 1L }.balanceAfter!!, 0.01)
        assertEquals(750_000.0, withBalances.first { it.id == 2L }.balanceAfter!!, 0.01)
        assertEquals(2_200_000.0, withBalances.first { it.id == 3L }.balanceAfter!!, 0.01)
        assertEquals(2_700_000.0, withBalances.first { it.id == 4L }.balanceAfter!!, 0.01)
    }

    @Test
    fun creditCardSummary_tracksUsagePaymentsAndLimit() {
        val card = Wallet(
            id = 10L,
            name = "VIB Cash Back",
            icon = "credit-card",
            walletType = "credit_card",
            creditLimit = 10_000_000.0,
            amount = 0.0,
            includeInTotal = false,
        )
        val bank = Wallet(
            id = 11L,
            name = "TPBank",
            icon = "tpbank-logo",
            walletType = "bank",
            creditLimit = null,
            amount = 5_000_000.0,
            includeInTotal = true,
        )

        val txs = listOf(
            tx(id = 1L, wallet = card, date = "2026-04-05", amount = 3_500_000.0, categoryType = "expense"),
            tx(id = 2L, wallet = card, date = "2026-04-10", amount = 500_000.0, categoryType = "income"),
            transfer(id = 3L, wallet = card, related = bank, date = "2026-04-15", amount = 1_000_000.0, direction = "in"),
        )

        val summary = FinanceAnalytics.buildCreditCardSummaries(listOf(card, bank), txs, "2026-04").single()
        assertEquals(3_500_000.0, summary.monthlyExpense, 0.01)
        assertEquals(500_000.0, summary.monthlyIncome, 0.01)
        assertEquals(1_000_000.0, summary.monthlyPayments, 0.01)
        assertEquals(2_000_000.0, summary.used, 0.01)
        assertEquals(8_000_000.0, summary.available!!, 0.01)
        assertEquals(20.0, summary.usedPercent, 0.01)
    }

    @Test
    fun categoryTree_ordersHierarchicallyAndPreventsCircularParents() {
        val root = Category(1L, "Ăn uống", "expense", "utensils", null)
        val child = Category(2L, "Cà phê", "expense", "coffee", 1L)
        val grandChild = Category(3L, "Trà sữa", "expense", "coffee", 2L)
        val other = Category(4L, "Di chuyển", "expense", "car", null)

        val ordered = FinanceAnalytics.orderCategoriesAsTree(listOf(grandChild, other, child, root))
        assertEquals(listOf(1L, 2L, 3L, 4L), ordered.map { it.category.id })
        assertEquals(listOf(0, 1, 2, 0), ordered.map { it.depth })

        val unavailable = FinanceAnalytics.getUnavailableParentIds(1L, listOf(root, child, grandChild, other))
        assertEquals(setOf(1L, 2L, 3L), unavailable)
    }

    @Test
    fun splitExpenses_calculatesBalancesAndMinimalTransfers() {
        val an = SplitMember("a", "An")
        val binh = SplitMember("b", "Bình")
        val chi = SplitMember("c", "Chi")
        val event = SplitEvent(
            id = "ev1",
            name = "Đà Lạt",
            createdAt = "2026-04-01T00:00:00Z",
            members = listOf(an, binh, chi),
            expenses = listOf(
                SplitExpense("e1", "Khách sạn", 900_000L, "a", "2026-04-01"),
                SplitExpense("e2", "Ăn tối", 300_000L, "b", "2026-04-01"),
            ),
        )
        val summary = FinanceAnalytics.calculateSplitBalances(event)
        assertEquals(1_200_000L, summary.totalSpent)
        assertEquals(400_000L, summary.fairShare)
        assertEquals(500_000L, summary.balances["a"])
        assertEquals(-100_000L, summary.balances["b"])
        assertEquals(-400_000L, summary.balances["c"])
        assertEquals(2, summary.transfers.size)
        assertEquals(500_000L, summary.transfers.sumOf { it.amount })
    }

    @Test
    fun salaryCalculation_matchesExpectedFormula() {
        val res = FinanceAnalytics.calculateSalary(SalaryInput())
        assertTrue(res.totalMonthMoney > 0L)
        assertTrue(res.netSalary in 1L..res.totalMonthMoney)
        // Health insurance = 10.5% of 24,000,000 = 2,520,000
        assertEquals(2_520_000L, res.healthInsuranceContributionMoney)
    }

    private fun tx(
        id: Long,
        wallet: Wallet,
        date: String,
        amount: Double,
        categoryType: String,
    ) = Transaction(
        id = id,
        note = "test",
        date = date,
        amount = amount,
        status = null,
        loanType = null,
        loanTransactionId = null,
        walletId = wallet.id,
        relatedWalletId = null,
        transactionSubtype = null,
        transferGroupId = null,
        transferDirection = null,
        categoryId = 1L,
        eventId = null,
        wallet = WalletRef(wallet.id, wallet.name, wallet.icon, wallet.walletType),
        relatedWallet = null,
        category = CategoryRef(1L, "Cat", categoryType, "tag"),
        event = null,
    )

    private fun transfer(
        id: Long,
        wallet: Wallet,
        related: Wallet,
        date: String,
        amount: Double,
        direction: String,
    ) = Transaction(
        id = id,
        note = "transfer",
        date = date,
        amount = amount,
        status = null,
        loanType = null,
        loanTransactionId = null,
        walletId = wallet.id,
        relatedWalletId = related.id,
        transactionSubtype = "transfer",
        transferGroupId = "g1",
        transferDirection = direction,
        categoryId = null,
        eventId = null,
        wallet = WalletRef(wallet.id, wallet.name, wallet.icon, wallet.walletType),
        relatedWallet = WalletRef(related.id, related.name, related.icon, related.walletType),
        category = null,
        event = null,
    )
}
