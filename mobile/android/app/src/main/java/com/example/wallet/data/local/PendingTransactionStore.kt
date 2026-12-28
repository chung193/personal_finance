package com.example.wallet.data.local

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import com.example.wallet.data.model.CategoryRef
import com.example.wallet.data.model.EventRef
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.WalletRef
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.abs

/**
 * A newly created transaction waiting for network connectivity so it can be sent to the API.
 * Snapshot names are stored so the row still renders correctly when the app starts offline.
 */
data class PendingTransaction(
    val localId: String,
    val userId: Long,
    val walletId: Long,
    val walletName: String,
    val walletIcon: String,
    val walletType: String,
    val categoryId: Long,
    val categoryName: String,
    val categoryType: String,
    val categoryIcon: String,
    val eventId: Long? = null,
    val eventName: String? = null,
    val amount: Long,
    val date: String,
    val note: String,
    val createdAt: Long,
) {
    val localTransactionId: Long
        get() = -(abs(localId.hashCode().toLong()).coerceAtLeast(1L))

    fun toTransaction(): Transaction = Transaction(
        id = localTransactionId,
        transactionCode = null,
        note = note,
        date = date,
        amount = amount.toDouble(),
        status = "pending_sync",
        loanType = null,
        loanTransactionId = null,
        walletId = walletId,
        relatedWalletId = null,
        transactionSubtype = null,
        transferGroupId = null,
        transferDirection = null,
        categoryId = categoryId,
        eventId = eventId,
        wallet = WalletRef(walletId, walletName, walletIcon, walletType),
        relatedWallet = null,
        category = CategoryRef(categoryId, categoryName, categoryType, categoryIcon),
        event = eventId?.let { id -> EventRef(id, eventName.orEmpty(), null, null, null) },
        pendingSync = true,
    )
}

class PendingTransactionStore(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun load(userId: Long): List<PendingTransaction> = synchronized(lock) {
        val raw = prefs.getString(key(userId), null) ?: return@synchronized emptyList()
        return@synchronized runCatching {
            val array = JSONArray(raw)
            val result = mutableListOf<PendingTransaction>()
            for (i in 0 until array.length()) {
                val obj = array.optJSONObject(i) ?: continue
                val localId = obj.optString("localId", "")
                val amount = obj.optLong("amount", 0L)
                if (localId.isBlank() || amount <= 0L) continue
                result.add(
                    PendingTransaction(
                        localId = localId,
                        userId = obj.optLong("userId", userId),
                        walletId = obj.optLong("walletId", 0L),
                        walletName = obj.optString("walletName", "Ví"),
                        walletIcon = obj.optString("walletIcon", "wallet.png"),
                        walletType = obj.optString("walletType", "cash"),
                        categoryId = obj.optLong("categoryId", 0L),
                        categoryName = obj.optString("categoryName", "Danh mục"),
                        categoryType = obj.optString("categoryType", "expense"),
                        categoryIcon = obj.optString("categoryIcon", "tag"),
                        eventId = if (obj.isNull("eventId")) null else obj.optLong("eventId"),
                        eventName = if (obj.isNull("eventName")) null else obj.optString("eventName"),
                        amount = amount,
                        date = obj.optString("date", ""),
                        note = obj.optString("note", ""),
                        createdAt = obj.optLong("createdAt", 0L),
                    )
                )
            }
            result
        }.getOrDefault(emptyList())
    }

    fun add(userId: Long, transaction: PendingTransaction): List<PendingTransaction> = synchronized(lock) {
        val next = load(userId) + transaction
        write(userId, next)
        next
    }

    fun update(userId: Long, transaction: PendingTransaction): List<PendingTransaction> = synchronized(lock) {
        val next = load(userId).map { if (it.localId == transaction.localId) transaction else it }
        write(userId, next)
        next
    }

    fun remove(userId: Long, localId: String): List<PendingTransaction> = synchronized(lock) {
        val next = load(userId).filterNot { it.localId == localId }
        write(userId, next)
        next
    }

    fun removeAll(userId: Long, localIds: Set<String>): List<PendingTransaction> = synchronized(lock) {
        val next = load(userId).filterNot { it.localId in localIds }
        write(userId, next)
        next
    }

    private fun write(userId: Long, transactions: List<PendingTransaction>) {
        val array = JSONArray()
        transactions.forEach { tx ->
            array.put(
                JSONObject()
                    .put("localId", tx.localId)
                    .put("userId", tx.userId)
                    .put("walletId", tx.walletId)
                    .put("walletName", tx.walletName)
                    .put("walletIcon", tx.walletIcon)
                    .put("walletType", tx.walletType)
                    .put("categoryId", tx.categoryId)
                    .put("categoryName", tx.categoryName)
                    .put("categoryType", tx.categoryType)
                    .put("categoryIcon", tx.categoryIcon)
                    .put("eventId", tx.eventId ?: JSONObject.NULL)
                    .put("eventName", tx.eventName ?: JSONObject.NULL)
                    .put("amount", tx.amount)
                    .put("date", tx.date)
                    .put("note", tx.note)
                    .put("createdAt", tx.createdAt)
            )
        }
        prefs.edit { putString(key(userId), array.toString()) }
    }

    private fun key(userId: Long): String = "pending_$userId"

    companion object {
        const val PREFS_NAME = "wallet_pending_transactions"
        private val lock = Any()
    }
}
