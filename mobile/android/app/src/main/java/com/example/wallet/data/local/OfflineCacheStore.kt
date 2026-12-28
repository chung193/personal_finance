package com.example.wallet.data.local

import android.content.Context
import com.example.wallet.data.model.CardReminder
import com.example.wallet.data.model.Category
import com.example.wallet.data.model.CategoryRef
import com.example.wallet.data.model.Event
import com.example.wallet.data.model.EventRef
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.Wallet
import com.example.wallet.data.model.WalletBalance
import com.example.wallet.data.model.WalletRef
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/** Snapshot of the core data loaded from the API, kept on-device for offline use. */
data class OfflineCacheData(
    val wallets: List<Wallet>,
    val categories: List<Category>,
    val events: List<Event>,
    val transactions: List<Transaction>,
    val walletBalances: List<WalletBalance>,
    val savedAt: Long,
)

class OfflineCacheStore(context: Context) {
    private val appContext = context.applicationContext
    private val dir = File(appContext.filesDir, "offline_cache").apply { mkdirs() }

    private fun file(userId: Long): File = File(dir, "cache_$userId.json")

    fun load(userId: Long): OfflineCacheData? = synchronized(lock) {
        val target = file(userId)
        if (!target.exists()) return@synchronized null
        return@synchronized runCatching {
            val root = JSONObject(target.readText())
            OfflineCacheData(
                wallets = root.optJSONArray("wallets").mapObjects(::parseWallet),
                categories = root.optJSONArray("categories").mapObjects(::parseCategory),
                events = root.optJSONArray("events").mapObjects(::parseEvent),
                transactions = root.optJSONArray("transactions").mapObjects(::parseTransaction),
                walletBalances = root.optJSONArray("walletBalances").mapObjects(::parseWalletBalance),
                savedAt = root.optLong("savedAt", 0L),
            )
        }.getOrNull()
    }

    fun save(
        userId: Long,
        wallets: List<Wallet>,
        categories: List<Category>,
        events: List<Event>,
        transactions: List<Transaction>,
        walletBalances: List<WalletBalance>,
    ) {
        synchronized(lock) {
            runCatching {
                val root = JSONObject()
                    .put("savedAt", System.currentTimeMillis())
                    .put("wallets", JSONArray().apply { wallets.forEach { put(walletToJson(it)) } })
                    .put("categories", JSONArray().apply { categories.forEach { put(categoryToJson(it)) } })
                    .put("events", JSONArray().apply { events.forEach { put(eventToJson(it)) } })
                    .put("transactions", JSONArray().apply {
                        transactions.filterNot { it.pendingSync }.forEach { put(transactionToJson(it)) }
                    })
                    .put("walletBalances", JSONArray().apply { walletBalances.forEach { put(walletBalanceToJson(it)) } })
                val target = file(userId)
                val temp = File(dir, "cache_$userId.json.tmp")
                temp.writeText(root.toString())
                if (!temp.renameTo(target)) {
                    target.writeText(root.toString())
                    temp.delete()
                }
            }
        }
    }

    fun clear(userId: Long) {
        synchronized(lock) {
            runCatching { file(userId).delete() }
        }
    }

    private fun <T> JSONArray?.mapObjects(transform: (JSONObject) -> T?): List<T> {
        if (this == null) return emptyList()
        val result = mutableListOf<T>()
        for (i in 0 until length()) {
            val obj = optJSONObject(i) ?: continue
            transform(obj)?.let { result.add(it) }
        }
        return result
    }

    private fun walletToJson(w: Wallet): JSONObject = JSONObject()
        .put("id", w.id)
        .put("name", w.name)
        .put("icon", w.icon)
        .put("wallet_type", w.walletType)
        .put("credit_limit", w.creditLimit ?: JSONObject.NULL)
        .put("amount", w.amount)
        .put("include_in_total", w.includeInTotal)
        .put("user_id", w.userId)
        .put(
            "card_reminder",
            w.cardReminder?.let {
                JSONObject().put("due", it.due).put("lead", it.lead).put("amount", it.amount)
            } ?: JSONObject.NULL
        )

    private fun parseWallet(obj: JSONObject): Wallet = Wallet(
        id = obj.getLong("id"),
        name = obj.optString("name", "Ví"),
        icon = obj.optString("icon", "wallet.png"),
        walletType = obj.optString("wallet_type", "cash"),
        creditLimit = obj.optDoubleOrNull("credit_limit"),
        amount = obj.optDouble("amount", 0.0),
        includeInTotal = obj.optBoolean("include_in_total", true),
        userId = obj.optLong("user_id", 0L),
        cardReminder = obj.optJSONObject("card_reminder")?.let {
            CardReminder(
                due = it.optString("due", ""),
                lead = it.optInt("lead", 0),
                amount = it.optLong("amount", 0L),
            )
        },
    )

    private fun categoryToJson(c: Category): JSONObject = JSONObject()
        .put("id", c.id)
        .put("name", c.name)
        .put("type", c.type)
        .put("icon", c.icon)
        .put("parent_id", c.parentId ?: JSONObject.NULL)
        .put("user_id", c.userId)

    private fun parseCategory(obj: JSONObject): Category = Category(
        id = obj.getLong("id"),
        name = obj.optString("name", ""),
        type = obj.optString("type", "expense"),
        icon = obj.optString("icon", "tag"),
        parentId = obj.optLongOrNull("parent_id"),
        userId = obj.optLong("user_id", 0L),
    )

    private fun eventToJson(e: Event): JSONObject = JSONObject()
        .put("id", e.id)
        .put("name", e.name)
        .put("description", e.description ?: JSONObject.NULL)
        .put("start_date", e.startDate ?: JSONObject.NULL)
        .put("end_date", e.endDate ?: JSONObject.NULL)
        .put("is_completed", e.isCompleted)
        .put("transactions_count", e.transactionsCount)
        .put("user_id", e.userId)

    private fun parseEvent(obj: JSONObject): Event = Event(
        id = obj.getLong("id"),
        name = obj.optString("name", ""),
        description = obj.optStringOrNull("description"),
        startDate = obj.optStringOrNull("start_date"),
        endDate = obj.optStringOrNull("end_date"),
        isCompleted = obj.optBoolean("is_completed", false),
        transactionsCount = obj.optInt("transactions_count", 0),
        userId = obj.optLong("user_id", 0L),
    )

    private fun walletRefToJson(ref: WalletRef): JSONObject = JSONObject()
        .put("id", ref.id)
        .put("name", ref.name)
        .put("icon", ref.icon)
        .put("wallet_type", ref.walletType)

    private fun parseWalletRef(obj: JSONObject): WalletRef = WalletRef(
        id = obj.getLong("id"),
        name = obj.optString("name", ""),
        icon = obj.optString("icon", "wallet.png"),
        walletType = obj.optString("wallet_type", "cash"),
    )

    private fun categoryRefToJson(ref: CategoryRef): JSONObject = JSONObject()
        .put("id", ref.id)
        .put("name", ref.name)
        .put("type", ref.type)
        .put("icon", ref.icon)

    private fun parseCategoryRef(obj: JSONObject): CategoryRef = CategoryRef(
        id = obj.getLong("id"),
        name = obj.optString("name", ""),
        type = obj.optString("type", "expense"),
        icon = obj.optString("icon", "tag"),
    )

    private fun eventRefToJson(ref: EventRef): JSONObject = JSONObject()
        .put("id", ref.id)
        .put("name", ref.name)
        .put("description", ref.description ?: JSONObject.NULL)
        .put("start_date", ref.startDate ?: JSONObject.NULL)
        .put("end_date", ref.endDate ?: JSONObject.NULL)

    private fun parseEventRef(obj: JSONObject): EventRef = EventRef(
        id = obj.getLong("id"),
        name = obj.optString("name", ""),
        description = obj.optStringOrNull("description"),
        startDate = obj.optStringOrNull("start_date"),
        endDate = obj.optStringOrNull("end_date"),
    )

    private fun transactionToJson(t: Transaction): JSONObject = JSONObject()
        .put("id", t.id)
        .put("transaction_code", t.transactionCode ?: JSONObject.NULL)
        .put("note", t.note)
        .put("date", t.date)
        .put("amount", t.amount)
        .put("remaining_amount", t.remainingAmount ?: JSONObject.NULL)
        .put("status", t.status ?: JSONObject.NULL)
        .put("loan_type", t.loanType ?: JSONObject.NULL)
        .put("loan_transaction_id", t.loanTransactionId ?: JSONObject.NULL)
        .put("wallet_id", t.walletId)
        .put("related_wallet_id", t.relatedWalletId ?: JSONObject.NULL)
        .put("transaction_subtype", t.transactionSubtype ?: JSONObject.NULL)
        .put("transfer_group_id", t.transferGroupId ?: JSONObject.NULL)
        .put("transfer_direction", t.transferDirection ?: JSONObject.NULL)
        .put("category_id", t.categoryId ?: JSONObject.NULL)
        .put("event_id", t.eventId ?: JSONObject.NULL)
        .put("wallet", t.wallet?.let(::walletRefToJson) ?: JSONObject.NULL)
        .put("related_wallet", t.relatedWallet?.let(::walletRefToJson) ?: JSONObject.NULL)
        .put("category", t.category?.let(::categoryRefToJson) ?: JSONObject.NULL)
        .put("event", t.event?.let(::eventRefToJson) ?: JSONObject.NULL)
        .put("balance_after", t.balanceAfter ?: JSONObject.NULL)
        .put("family_member_id", t.familyMemberId ?: JSONObject.NULL)
        .put("family_member_name", t.familyMemberName ?: JSONObject.NULL)

    private fun parseTransaction(obj: JSONObject): Transaction = Transaction(
        id = obj.getLong("id"),
        transactionCode = obj.optStringOrNull("transaction_code"),
        note = obj.optString("note", ""),
        date = obj.optString("date", "").take(10),
        amount = obj.optDouble("amount", 0.0),
        remainingAmount = obj.optDoubleOrNull("remaining_amount"),
        status = obj.optStringOrNull("status"),
        loanType = obj.optStringOrNull("loan_type"),
        loanTransactionId = obj.optLongOrNull("loan_transaction_id"),
        walletId = obj.optLong("wallet_id", 0L),
        relatedWalletId = obj.optLongOrNull("related_wallet_id"),
        transactionSubtype = obj.optStringOrNull("transaction_subtype"),
        transferGroupId = obj.optStringOrNull("transfer_group_id"),
        transferDirection = obj.optStringOrNull("transfer_direction"),
        categoryId = obj.optLongOrNull("category_id"),
        eventId = obj.optLongOrNull("event_id"),
        wallet = obj.optJSONObject("wallet")?.let(::parseWalletRef),
        relatedWallet = obj.optJSONObject("related_wallet")?.let(::parseWalletRef),
        category = obj.optJSONObject("category")?.let(::parseCategoryRef),
        event = obj.optJSONObject("event")?.let(::parseEventRef),
        balanceAfter = obj.optDoubleOrNull("balance_after"),
        familyMemberId = obj.optLongOrNull("family_member_id"),
        familyMemberName = obj.optStringOrNull("family_member_name"),
    )

    private fun walletBalanceToJson(b: WalletBalance): JSONObject = JSONObject()
        .put("id", b.id)
        .put("name", b.name)
        .put("wallet_type", b.walletType)
        .put("include_in_total", b.includeInTotal)
        .put("current_balance", b.currentBalance)
        .put("credit_used_amount", b.creditUsedAmount ?: JSONObject.NULL)

    private fun parseWalletBalance(obj: JSONObject): WalletBalance = WalletBalance(
        id = obj.getLong("id"),
        name = obj.optString("name", "Ví"),
        walletType = obj.optString("wallet_type", "cash"),
        includeInTotal = obj.optBoolean("include_in_total", true),
        currentBalance = obj.optDouble("current_balance", 0.0),
        creditUsedAmount = obj.optDoubleOrNull("credit_used_amount"),
    )

    private fun JSONObject.optStringOrNull(key: String): String? =
        if (isNull(key)) null else optString(key).takeIf { it.isNotBlank() && it != "null" }

    private fun JSONObject.optLongOrNull(key: String): Long? =
        if (isNull(key)) null else optLong(key)

    private fun JSONObject.optDoubleOrNull(key: String): Double? =
        if (isNull(key)) null else optDouble(key)

    companion object {
        private val lock = Any()
    }
}
