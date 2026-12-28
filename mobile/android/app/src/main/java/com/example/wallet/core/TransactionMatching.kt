package com.example.wallet.core

import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.TransactionFilters

fun Transaction.matchesFilters(filters: TransactionFilters): Boolean {
    val txDate = date.take(10)
    if (filters.fromDate.isNotBlank() && txDate < filters.fromDate.take(10)) return false
    if (filters.toDate.isNotBlank() && txDate > filters.toDate.take(10)) return false
    if (filters.walletId != null && walletId != filters.walletId) return false
    if (filters.categoryId != null && categoryId != filters.categoryId) return false
    if (filters.eventId != null && eventId != filters.eventId) return false
    if (filters.minAmount.isNotBlank()) {
        val min = filters.minAmount.trim().toDoubleOrNull()
        if (min != null && amount < min) return false
    }
    if (filters.maxAmount.isNotBlank()) {
        val max = filters.maxAmount.trim().toDoubleOrNull()
        if (max != null && amount > max) return false
    }
    if (filters.note.isNotBlank()) {
        val needle = normalizeVietnamese(filters.note.trim())
        val haystack = normalizeVietnamese(note)
        if (needle.isNotEmpty() && !haystack.contains(needle)) return false
    }
    if (filters.type.isNotBlank() && effectiveType != filters.type) return false
    return true
}

fun sortTransactionsNewestFirst(transactions: List<Transaction>): List<Transaction> =
    transactions.sortedWith(
        compareByDescending<Transaction> { it.date.take(10) }
            .thenByDescending { it.pendingSync }
            .thenByDescending { it.id }
    )
