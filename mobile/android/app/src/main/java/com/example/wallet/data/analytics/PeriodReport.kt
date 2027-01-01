package com.example.wallet.data.analytics

import com.example.wallet.data.model.Transaction
import java.time.YearMonth

data class MonthlyFlow(val month: YearMonth, val income: Double, val expense: Double)
data class Slice(val name: String, val amount: Double)
data class PeriodReport(val months: List<MonthlyFlow>, val wallets: List<Slice>, val categories: List<Slice>, val members: List<Slice>)

fun periodReport(all: List<Transaction>, year: Int, quarter: Int, type: String): PeriodReport {
    val first = YearMonth.of(year, if (quarter == 0) 1 else 3 * quarter - 2)
    val months = List(if (quarter == 0) 12 else 3) { first.plusMonths(it.toLong()) }
    val grouped = all.filter {
        it.effectiveType != null && (it.status == null || it.status == "completed") && it.amount > 0
    }.groupBy { it.date.take(7) }
    val rows = months.map { month ->
        val records = grouped[month.toString()].orEmpty()
        fun sum(flow: String) = records.filter { it.effectiveType == flow }.sumOf { it.amount }
        MonthlyFlow(month, sum("income"), sum("expense"))
    }
    val selected = months.flatMap { grouped[it.toString()].orEmpty() }.filter { it.effectiveType == type }
    fun slices(key: (Transaction) -> Long?, title: (Transaction) -> String): List<Slice> {
        val groups = selected.groupBy(key)
        val labels = groups.mapValues { title(it.value.first()) }
        val counts = labels.values.groupingBy { it }.eachCount()
        return groups.map { (id, items) ->
            val name = labels.getValue(id)
            Slice(if (counts[name] == 1) name else "$name #$id", items.sumOf { it.amount })
        }.sortedByDescending { it.amount }
    }
    return PeriodReport(rows,
        slices({ it.walletId }, { it.wallet?.name ?: "Ví ${it.walletId}" }),
        selected.groupBy { it.category?.name ?: "Khác" }.map { (name, items) ->
            Slice(name, items.sumOf { it.amount })
        }.sortedByDescending { it.amount },
        if (selected.any { it.familyMemberId != null }) {
            slices({ it.familyMemberId }, { it.familyMemberName ?: "Thành viên" })
        } else emptyList())
}
