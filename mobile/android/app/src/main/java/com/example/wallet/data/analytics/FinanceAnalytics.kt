package com.example.wallet.data.analytics

import com.example.wallet.data.model.Category
import com.example.wallet.data.model.CategoryNode
import com.example.wallet.data.model.SalaryInput
import com.example.wallet.data.model.SalaryResult
import com.example.wallet.data.model.SplitBalancesSummary
import com.example.wallet.data.model.SplitEvent
import com.example.wallet.data.model.SplitSettlement
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.Wallet
import com.example.wallet.data.model.WalletSummary
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToLong

data class BreakdownEntry(
    val id: Long,
    val name: String,
    val icon: String,
    val amount: Double,
)

data class WeeklyFlowPoint(
    val index: Int,
    val startDay: Int,
    val endDay: Int,
    val income: Double,
    val expense: Double,
)

data class DashboardAnalytics(
    val income: Double,
    val expense: Double,
    val net: Double,
    val incomeByCategory: List<BreakdownEntry>,
    val expenseByCategory: List<BreakdownEntry>,
    val incomeByWallet: List<BreakdownEntry>,
    val expenseByWallet: List<BreakdownEntry>,
    val weeklyFlow: List<WeeklyFlowPoint>,
)

data class CreditCardSummary(
    val wallet: Wallet,
    val cardTransactions: List<Transaction>,
    val monthlyExpense: Double,
    val monthlyIncome: Double,
    val monthlyPayments: Double,
    val creditLimit: Double?,
    val used: Double,
    val available: Double?,
    val usedPercent: Double,
)

object FinanceAnalytics {

    private fun roundMoney(amount: Double): Double =
        kotlin.math.round(amount * 100.0) / 100.0

    fun walletDelta(transaction: Transaction): Double {
        val amount = transaction.amount
        if (!amount.isFinite() || amount < 0.0) return 0.0

        if (transaction.isTransfer) {
            return when (transaction.transferDirection) {
                "in" -> amount
                "out" -> -amount
                else -> 0.0
            }
        }

        return when (transaction.effectiveType) {
            "income" -> amount
            "expense" -> -amount
            else -> 0.0
        }
    }

    fun getWalletBalanceSummaries(
        wallets: List<Wallet>,
        transactions: List<Transaction>,
    ): List<WalletSummary> {
        val transferNetByWallet = mutableMapOf<Long, Double>()
        val activityNetByWallet = mutableMapOf<Long, Double>()

        transactions.forEach { tx ->
            val walletId = tx.wallet?.id ?: tx.walletId
            val delta = walletDelta(tx)
            if (tx.isTransfer) {
                transferNetByWallet[walletId] = (transferNetByWallet[walletId] ?: 0.0) + delta
            } else {
                activityNetByWallet[walletId] = (activityNetByWallet[walletId] ?: 0.0) + delta
            }
        }

        return wallets.map { wallet ->
            val transferNet = transferNetByWallet[wallet.id] ?: 0.0
            val activityNet = activityNetByWallet[wallet.id] ?: 0.0
            val initialAmount = roundMoney(wallet.amount - transferNet)
            val currentBalance = roundMoney(wallet.amount + activityNet)
            WalletSummary(
                wallet = wallet,
                initialAmount = initialAmount,
                currentBalance = currentBalance,
                transferNetAmount = roundMoney(transferNet),
            )
        }
    }

    fun attachBalancesAfterTransactions(
        displayedTransactions: List<Transaction>,
        wallets: List<Wallet>,
        allTransactions: List<Transaction>,
    ): List<Transaction> {
        val summaries = getWalletBalanceSummaries(wallets, allTransactions)
        val runningBalances = summaries.associate { it.wallet.id to it.initialAmount }.toMutableMap()
        val balanceAfterById = mutableMapOf<Long, Double>()

        allTransactions
            .sortedWith(compareBy<Transaction> { it.date.take(10) }.thenBy { it.id })
            .forEach { tx ->
                val walletId = tx.wallet?.id ?: tx.walletId
                val current = runningBalances[walletId] ?: return@forEach
                val next = roundMoney(current + walletDelta(tx))
                runningBalances[walletId] = next
                balanceAfterById[tx.id] = next
            }

        return displayedTransactions.map { tx ->
            tx.copy(balanceAfter = balanceAfterById[tx.id])
        }
    }

    fun buildDashboardAnalytics(
        transactions: List<Transaction>,
        daysInMonth: Int,
    ): DashboardAnalytics {
        var income = 0.0
        var expense = 0.0
        val categoryIncome = mutableMapOf<Long, BreakdownEntry>()
        val categoryExpense = mutableMapOf<Long, BreakdownEntry>()
        val walletIncome = mutableMapOf<Long, BreakdownEntry>()
        val walletExpense = mutableMapOf<Long, BreakdownEntry>()

        val weeksCount = ((daysInMonth - 1) / 7) + 1
        val weekIncome = DoubleArray(weeksCount)
        val weekExpense = DoubleArray(weeksCount)

        transactions.forEach { tx ->
            val type = tx.effectiveType ?: return@forEach
            val amount = tx.amount
            if (!amount.isFinite() || amount < 0.0) return@forEach

            if (type == "income") income += amount else expense += amount

            tx.category?.let { cat ->
                val target = if (type == "income") categoryIncome else categoryExpense
                val existing = target[cat.id]
                target[cat.id] = BreakdownEntry(
                    id = cat.id,
                    name = cat.name.ifBlank { "Không phân loại" },
                    icon = cat.icon,
                    amount = (existing?.amount ?: 0.0) + amount,
                )
            }

            tx.wallet?.let { w ->
                val target = if (type == "income") walletIncome else walletExpense
                val existing = target[w.id]
                target[w.id] = BreakdownEntry(
                    id = w.id,
                    name = w.name.ifBlank { "Không xác định" },
                    icon = w.icon,
                    amount = (existing?.amount ?: 0.0) + amount,
                )
            }

            val day = tx.date.takeIf { it.length >= 10 }?.substring(8, 10)?.toIntOrNull()
            if (day != null && day in 1..daysInMonth) {
                val weekIdx = (day - 1) / 7
                if (weekIdx in 0 until weeksCount) {
                    if (type == "income") weekIncome[weekIdx] += amount
                    else weekExpense[weekIdx] += amount
                }
            }
        }

        val weeklyFlow = (0 until weeksCount).map { idx ->
            val startDay = idx * 7 + 1
            WeeklyFlowPoint(
                index = idx + 1,
                startDay = startDay,
                endDay = min(startDay + 6, daysInMonth),
                income = weekIncome[idx],
                expense = weekExpense[idx],
            )
        }

        return DashboardAnalytics(
            income = income,
            expense = expense,
            net = income - expense,
            incomeByCategory = categoryIncome.values.sortedByDescending { it.amount },
            expenseByCategory = categoryExpense.values.sortedByDescending { it.amount },
            incomeByWallet = walletIncome.values.sortedByDescending { it.amount },
            expenseByWallet = walletExpense.values.sortedByDescending { it.amount },
            weeklyFlow = weeklyFlow,
        )
    }

    fun buildCreditCardSummaries(
        wallets: List<Wallet>,
        transactions: List<Transaction>,
        month: String,
    ): List<CreditCardSummary> {
        return wallets
            .filter { it.walletType == "credit_card" }
            .map { wallet ->
                val cardTxs = transactions.filter { (it.wallet?.id ?: it.walletId) == wallet.id }
                var outstanding = 0.0
                var monthlyExpense = 0.0
                var monthlyIncome = 0.0
                var monthlyPayments = 0.0

                cardTxs.forEach { tx ->
                    val amount = tx.amount
                    if (!amount.isFinite() || amount < 0.0) return@forEach
                    val inMonth = tx.date.startsWith(month)

                    if (tx.isTransfer) {
                        if (tx.transferDirection == "in") {
                            outstanding -= amount
                            if (inMonth) monthlyPayments += amount
                        } else if (tx.transferDirection == "out") {
                            outstanding += amount
                        }
                    } else {
                        when (tx.effectiveType) {
                            "expense" -> {
                                outstanding += amount
                                if (inMonth) monthlyExpense += amount
                            }
                            "income" -> {
                                outstanding -= amount
                                if (inMonth) monthlyIncome += amount
                            }
                        }
                    }
                }

                val limit = wallet.creditLimit
                val used = max(0.0, outstanding)
                CreditCardSummary(
                    wallet = wallet,
                    cardTransactions = cardTxs,
                    monthlyExpense = monthlyExpense,
                    monthlyIncome = monthlyIncome,
                    monthlyPayments = monthlyPayments,
                    creditLimit = limit,
                    used = used,
                    available = limit?.let { it - used },
                    usedPercent = if (limit != null && limit > 0.0) (used / limit) * 100.0 else 0.0,
                )
            }
    }

    fun orderCategoriesAsTree(categories: List<Category>): List<CategoryNode> {
        val byId = categories.associateBy { it.id }
        val childrenMap = mutableMapOf<Long?, MutableList<Category>>()
        val childCountMap = mutableMapOf<Long, Int>()

        categories.forEach { category ->
            val parentId = category.parentId?.takeIf { it > 0 && it != category.id && byId.containsKey(it) }
            childrenMap.getOrPut(parentId) { mutableListOf() }.add(category)
            if (parentId != null) {
                childCountMap[parentId] = (childCountMap[parentId] ?: 0) + 1
            }
        }
        childrenMap.values.forEach { list ->
            list.sortBy { com.example.wallet.core.normalizeVietnamese(it.name) }
        }

        val result = mutableListOf<CategoryNode>()
        val visited = mutableSetOf<Long>()

        fun visit(category: Category, depth: Int) {
            if (!visited.add(category.id)) return
            result.add(CategoryNode(category, depth, childCountMap[category.id] ?: 0))
            childrenMap[category.id]?.forEach { child -> visit(child, depth + 1) }
        }

        childrenMap[null]?.forEach { root -> visit(root, 0) }
        categories.sortedBy { com.example.wallet.core.normalizeVietnamese(it.name) }.forEach { cat -> visit(cat, 0) }
        return result
    }

    fun getUnavailableParentIds(categoryId: Long?, categories: List<Category>): Set<Long> {
        if (categoryId == null) return emptySet()
        val unavailable = mutableSetOf(categoryId)
        var changed = true
        while (changed) {
            changed = false
            categories.forEach { cat ->
                if (cat.parentId != null && unavailable.contains(cat.parentId) && unavailable.add(cat.id)) {
                    changed = true
                }
            }
        }
        return unavailable
    }

    fun calculateSplitBalances(event: SplitEvent): SplitBalancesSummary {
        val members = event.members
        if (members.isEmpty()) {
            return SplitBalancesSummary(0L, 0L, emptyMap(), emptyMap(), emptyMap(), emptyList())
        }

        val total = event.expenses.sumOf { max(0L, it.amount) }
        val baseShare = total / members.size
        var remainder = total - baseShare * members.size

        val shares = mutableMapOf<String, Long>()
        val paid = members.associate { it.id to 0L }.toMutableMap()

        members.forEach { member ->
            val extra = if (remainder > 0) 1L else 0L
            shares[member.id] = baseShare + extra
            if (remainder > 0) remainder--
        }

        val memberIds = members.map { it.id }.toSet()
        event.expenses.forEach { expense ->
            if (expense.payerId in memberIds) {
                paid[expense.payerId] = (paid[expense.payerId] ?: 0L) + max(0L, expense.amount)
            }
        }

        val balances = members.associate { member ->
            member.id to ((paid[member.id] ?: 0L) - (shares[member.id] ?: 0L))
        }

        val creditors = members
            .filter { (balances[it.id] ?: 0L) > 0L }
            .map { it.id to (balances[it.id] ?: 0L) }
            .toMutableList()
        val debtors = members
            .filter { (balances[it.id] ?: 0L) < 0L }
            .map { it.id to abs(balances[it.id] ?: 0L) }
            .toMutableList()

        val transfers = mutableListOf<SplitSettlement>()
        var cIdx = 0
        var dIdx = 0
        while (cIdx < creditors.size && dIdx < debtors.size) {
            val (credId, credAmt) = creditors[cIdx]
            val (debtId, debtAmt) = debtors[dIdx]
            val amount = min(credAmt, debtAmt)
            if (amount > 0L) {
                transfers.add(SplitSettlement(fromMemberId = debtId, toMemberId = credId, amount = amount))
            }
            val newCred = credAmt - amount
            val newDebt = debtAmt - amount
            creditors[cIdx] = credId to newCred
            debtors[dIdx] = debtId to newDebt
            if (newCred == 0L) cIdx++
            if (newDebt == 0L) dIdx++
        }

        val fairShare = (total.toDouble() / members.size).roundToLong()
        return SplitBalancesSummary(
            totalSpent = total,
            fairShare = fairShare,
            shares = shares,
            paid = paid,
            balances = balances,
            transfers = transfers,
        )
    }

    fun calculateSalary(input: SalaryInput): SalaryResult {
        val trialRate = 0.85
        val safeTotalDay = max(0.0, input.totalDay)
        val safeNormalDays = max(0.0, input.normalDays)
        val clampedTrialDays = min(max(0.0, input.trialDays), safeNormalDays)
        val officialNormalDays = max(0.0, safeNormalDays - clampedTrialDays)

        val safeHolidayWork = max(0.0, input.holidayWorkPay)
        val clampedTrialHolidayWork = min(max(0.0, input.trialHolidayWorkDays), safeHolidayWork)
        val officialHolidayWorkDays = max(0.0, safeHolidayWork - clampedTrialHolidayWork)

        val safeHolidayOff = max(0.0, input.holidayOffWorkPay)
        val clampedTrialHolidayOff = min(max(0.0, input.trialHolidayOffDays), safeHolidayOff)
        val officialHolidayOffDays = max(0.0, safeHolidayOff - clampedTrialHolidayOff)

        val dayRate = if (safeTotalDay > 0.0) input.salary.toDouble() / safeTotalDay else 0.0

        val probationSalary = if (safeTotalDay > 0.0) (dayRate * clampedTrialDays * trialRate).roundToLong() else 0L
        val normalSalary = if (safeTotalDay > 0.0) (dayRate * officialNormalDays).roundToLong() else 0L
        // Holiday work is paid at 400% of the hourly rate, using standard monthly
        // hours and the number of hours worked in each holiday (web app parity).
        val hourlyRate = if (input.standardHours > 0.0) input.salary.toDouble() / input.standardHours else 0.0
        val holidayWorkSalary = (hourlyRate * max(0.0, input.holidayHoursPerDay) * 4.0 *
            (clampedTrialHolidayWork * trialRate + officialHolidayWorkDays)).roundToLong()
        val holidayOffSalary = if (safeTotalDay > 0.0) {
            (dayRate * (clampedTrialHolidayOff * trialRate + officialHolidayOffDays)).roundToLong()
        } else 0L

        val nightMoney = if (input.nightPay > 0.0) (input.nightPay * input.nightAllowance).roundToLong() else 0L
        val hazardousMoney = when {
            safeTotalDay <= 0.0 -> 0L
            input.annualLeave <= 0.0 -> input.hazardousAllowance
            else -> ((input.hazardousAllowance.toDouble() / safeTotalDay) * (safeTotalDay - input.annualLeave)).roundToLong()
        }
        val mealMoney = (input.mealAllowance.toDouble() * max(0.0, input.nightPay)).roundToLong()
        val parkingMoney = when {
            safeTotalDay <= 0.0 -> 0L
            input.annualLeave == 0.0 -> input.parkingAllowance
            else -> ((input.parkingAllowance.toDouble() / safeTotalDay) * (safeTotalDay - input.annualLeave)).roundToLong()
        }

        val totalMonthMoney = parkingMoney + hazardousMoney + probationSalary + holidayWorkSalary +
            holidayOffSalary + nightMoney + normalSalary + mealMoney

        val taxableIncomeMoney = normalSalary + probationSalary + holidayWorkSalary + holidayOffSalary + parkingMoney
        val healthInsuranceMoney = ((input.insuranceSalaryBase.toDouble() / 100.0) * input.healthInsuranceContribution).roundToLong()
        val taxableIncome = max(0L, taxableIncomeMoney - input.totalPersonalIncomeTaxDeductions - healthInsuranceMoney)
        val tax = ((taxableIncome.toDouble() / 100.0) * 5.0).roundToLong()
        val totalTaxMoney = tax + healthInsuranceMoney
        val netSalary = totalMonthMoney - totalTaxMoney - input.otherDeductions + input.otherAdditions

        return SalaryResult(
            officialNormalDays = officialNormalDays,
            officialHolidayWorkDays = officialHolidayWorkDays,
            officialHolidayOffDays = officialHolidayOffDays,
            probationSalary = probationSalary,
            normalSalary = normalSalary,
            holidayWorkSalary = holidayWorkSalary,
            holidayOffSalary = holidayOffSalary,
            nightMoney = nightMoney,
            hazardousMoney = hazardousMoney,
            mealMoney = mealMoney,
            parkingMoney = parkingMoney,
            totalMonthMoney = totalMonthMoney,
            taxableIncomeMoney = taxableIncomeMoney,
            taxableIncome = taxableIncome,
            tax = tax,
            healthInsuranceContributionMoney = healthInsuranceMoney,
            totalTaxMoney = totalTaxMoney,
            netSalary = netSalary,
        )
    }
}
