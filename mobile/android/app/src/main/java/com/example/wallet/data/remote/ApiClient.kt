package com.example.wallet.data.remote

import com.example.wallet.data.model.CardReminder
import com.example.wallet.BuildConfig
import com.example.wallet.data.model.AdminUser
import com.example.wallet.data.model.CategoryTrendRow
import com.example.wallet.data.model.CategoryTrends
import com.example.wallet.data.model.BudgetItem
import com.example.wallet.data.model.Category
import com.example.wallet.data.model.CategoryRef
import com.example.wallet.data.model.Event
import com.example.wallet.data.model.EventRef
import com.example.wallet.data.model.MonthlyBudget
import com.example.wallet.data.model.NotificationItem
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.TransactionFilters
import com.example.wallet.data.model.TransactionReport
import com.example.wallet.data.model.TelegramLink
import com.example.wallet.data.model.TelegramSettings
import com.example.wallet.data.model.UserSession
import com.example.wallet.data.model.WalletBalance
import com.example.wallet.data.model.Wallet
import com.example.wallet.data.model.WalletRef
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

class ApiException(val code: Int, override val message: String) : Exception(message)

object ApiClient {
    private val baseUrl = BuildConfig.API_BASE_URL.trimEnd('/') + "/"

    // ---- Auth ----

    suspend fun login(email: String, password: String): UserSession {
        val body = JSONObject().put("email", email).put("password", password)
        return authenticate("login", body)
    }

    suspend fun googleClientId(): String {
        val data = request("GET", "login/google").getJSONObject("data")
        return if (data.isNull("client_id")) "" else data.optString("client_id")
    }

    suspend fun googleLogin(credential: String, password: String?): UserSession {
        return authenticate("login/google", JSONObject().put("credential", credential).put("password", password))
    }

    private suspend fun authenticate(path: String, body: JSONObject): UserSession {
        val json = request("POST", path, body = body.put("platform", "android"))
        val data = json.getJSONObject("data")
        val user = data.optJSONObject("user") ?: JSONObject()
        return UserSession(
            token = data.getString("token"),
            id = user.optLong("id", 0L),
            name = user.optString("name", ""),
            email = user.optString("email", ""),
            type = user.optString("type", "user"),
            showTour = data.optBoolean("show_tour", false),
        )
    }

    suspend fun register(name: String, email: String, password: String, passwordConfirmation: String): String {
        val body = JSONObject()
            .put("name", name)
            .put("email", email)
            .put("password", password)
            .put("password_confirmation", passwordConfirmation)
        val json = request("POST", "register", body = body)
        return json.optString("message", "Đăng ký tài khoản thành công!")
    }

    suspend fun forgotPassword(email: String): String {
        val body = JSONObject().put("email", email)
        val json = request("POST", "forgot-password", body = body)
        return json.optString("message", "Nếu email tồn tại, hướng dẫn đặt lại mật khẩu sẽ được gửi.")
    }

    // ---- Notifications ----

    suspend fun getNotifications(token: String): List<NotificationItem> {
        val json = request("GET", "notifications/summary", token = token)
        val data = json.optJSONObject("data") ?: JSONObject()
        val array = data.optJSONArray("notifications") ?: JSONArray()
        return buildList {
            for (i in 0 until array.length()) {
                val obj = array.getJSONObject(i)
                add(
                    NotificationItem(
                        id = obj.optString("id", i.toString()),
                        type = obj.optString("type", "info"),
                        title = obj.optString("title", ""),
                        message = obj.optString("message", ""),
                        month = obj.optString("month").takeIf(String::isNotBlank),
                    )
                )
            }
        }
    }

    // ---- Wallets ----

    suspend fun familyWallets(token: String): List<Wallet> {
        val data = request("GET", "families/wallets", token).getJSONArray("data")
        return List(data.length()) { i ->
            val item = data.getJSONObject(i)
            parseWallet(item).copy(name = "Chung · " + item.getString("family_name") + " · " + item.getString("name"))
        }
    }

    private fun JSONObject.isIncludedInTotal(): Boolean =
        optInt("include_in_total", 0) == 1 || optBoolean("include_in_total", false)

    suspend fun getWalletBalances(token: String): List<WalletBalance> {
        val json = request("GET", "wallet/balances", token = token)
        val array = extractDataArray(json)
        return buildList {
            for (i in 0 until array.length()) {
                val item = array.getJSONObject(i)
                add(
                    WalletBalance(
                        id = item.optLong("id"),
                        name = item.optString("name", "Ví"),
                        walletType = item.optString("wallet_type", "cash"),
                        includeInTotal = item.isIncludedInTotal(),
                        currentBalance = item.optDouble("current_balance", 0.0),
                        creditUsedAmount = if (item.isNull("credit_used_amount")) null
                            else item.optDouble("credit_used_amount", 0.0),
                    )
                )
            }
        }
    }

    suspend fun getAllWallets(token: String): List<Wallet> {
        val json = request("GET", "wallet/all", token = token)
        val array = extractDataArray(json)
        return buildList {
            for (i in 0 until array.length()) {
                add(parseWallet(array.getJSONObject(i)))
            }
        }
    }

    private fun JSONObject.setReminder(reminder: CardReminder?) {
        put("card_reminder", reminder?.let {
            JSONObject().put("due", it.due).put("lead", it.lead).put("amount", it.amount)
        } ?: JSONObject.NULL)
    }

    suspend fun createWallet(
        token: String,
        name: String,
        amount: Long,
        walletType: String,
        creditLimit: Long?,
        reminder: CardReminder?,
        includeInTotal: Boolean,
        icon: String,
    ): Wallet {
        val body = JSONObject()
            .put("name", name)
            .put("amount", amount)
            .put("wallet_type", walletType)
            .put("credit_limit", creditLimit ?: JSONObject.NULL)
            .put("include_in_total", includeInTotal)
            .put("icon", icon)
        if (reminder != null) body.setReminder(reminder)
        val json = request("POST", "wallet", token = token, body = body)
        return parseWallet(json.getJSONObject("data"))
    }

    suspend fun updateWallet(
        previousReminder: CardReminder?,
        token: String,
        id: Long,
        name: String,
        amount: Long?,
        walletType: String,
        creditLimit: Long?,
        reminder: CardReminder?,
        includeInTotal: Boolean,
        icon: String,
    ): Wallet {
        val body = JSONObject()
            .put("name", name)
            .put("wallet_type", walletType)
            .put("credit_limit", creditLimit ?: JSONObject.NULL)
            .put("include_in_total", includeInTotal)
            .put("icon", icon)
        if (reminder != previousReminder) body.setReminder(reminder)
        if (amount != null) body.put("amount", amount)
        val json = request("PUT", "wallet/$id", token = token, body = body)
        return parseWallet(json.getJSONObject("data"))
    }

    suspend fun bulkDeleteWallets(token: String, ids: List<Long>) {
        val body = JSONObject().put("ids", JSONArray(ids))
        request("DELETE", "wallet/bulk", token = token, body = body)
    }

    // ---- Categories ----

    suspend fun getAllCategories(token: String): List<Category> {
        val json = request("GET", "category/all", token = token)
        val array = extractDataArray(json)
        return buildList {
            for (i in 0 until array.length()) {
                add(parseCategory(array.getJSONObject(i)))
            }
        }
    }

    suspend fun createCategory(
        token: String,
        name: String,
        type: String,
        icon: String,
        parentId: Long?,
    ): Category {
        val body = JSONObject()
            .put("name", name)
            .put("type", type)
            .put("icon", icon)
            .put("parent_id", parentId ?: 0L)
        val json = request("POST", "category", token = token, body = body)
        return parseCategory(json.getJSONObject("data"))
    }

    suspend fun updateCategory(
        token: String,
        id: Long,
        name: String,
        type: String,
        icon: String,
        parentId: Long?,
    ): Category {
        val body = JSONObject()
            .put("name", name)
            .put("type", type)
            .put("icon", icon)
            .put("parent_id", parentId ?: 0L)
        val json = request("PUT", "category/$id", token = token, body = body)
        return parseCategory(json.getJSONObject("data"))
    }

    suspend fun bulkDeleteCategories(token: String, ids: List<Long>) {
        val body = JSONObject().put("ids", JSONArray(ids))
        request("DELETE", "category/bulk", token = token, body = body)
    }

    // ---- Events ----

    suspend fun getAllEvents(token: String): List<Event> {
        val json = request("GET", "event/all", token = token)
        val array = extractDataArray(json)
        return buildList {
            for (i in 0 until array.length()) {
                add(parseEvent(array.getJSONObject(i)))
            }
        }
    }

    suspend fun getEvent(token: String, id: Long): Event {
        val json = request("GET", "event/$id", token = token)
        return parseEvent(json.getJSONObject("data"))
    }

    suspend fun createEvent(
        token: String,
        name: String,
        description: String?,
        startDate: String?,
        endDate: String?,
        isCompleted: Boolean,
    ): Event {
        val body = JSONObject()
            .put("name", name)
            .put("description", description ?: JSONObject.NULL)
            .put("start_date", startDate ?: JSONObject.NULL)
            .put("end_date", endDate ?: JSONObject.NULL)
            .put("is_completed", isCompleted)
        val json = request("POST", "event", token = token, body = body)
        return parseEvent(json.getJSONObject("data"))
    }

    suspend fun updateEvent(
        token: String,
        id: Long,
        name: String,
        description: String?,
        startDate: String?,
        endDate: String?,
        isCompleted: Boolean,
    ): Event {
        val body = JSONObject()
            .put("name", name)
            .put("description", description ?: JSONObject.NULL)
            .put("start_date", startDate ?: JSONObject.NULL)
            .put("end_date", endDate ?: JSONObject.NULL)
            .put("is_completed", isCompleted)
        val json = request("PUT", "event/$id", token = token, body = body)
        return parseEvent(json.getJSONObject("data"))
    }

    suspend fun deleteEvent(token: String, id: Long) {
        request("DELETE", "event/$id", token = token)
    }

    // ---- Transactions & Transfers & Loans ----

    suspend fun getTransactionReport(
        token: String,
        filters: TransactionFilters = TransactionFilters(),
    ): TransactionReport {
        val queryParts = buildList {
            if (filters.fromDate.isNotBlank()) add("from_date=${encode(filters.fromDate)}")
            if (filters.toDate.isNotBlank()) add("to_date=${encode(filters.toDate)}")
            filters.walletId?.let { add("wallet_id=$it") }
            filters.categoryId?.let { add("category_id=$it") }
            filters.eventId?.let { add("event_id=$it") }
            if (filters.minAmount.isNotBlank()) add("min_amount=${encode(filters.minAmount)}")
            if (filters.maxAmount.isNotBlank()) add("max_amount=${encode(filters.maxAmount)}")
            if (filters.note.isNotBlank()) add("note=${encode(filters.note.trim())}")
            if (filters.type.isNotBlank()) add("type=${encode(filters.type)}")
        }
        val path = if (queryParts.isEmpty()) "transaction/report" else "transaction/report?${queryParts.joinToString("&")}"
        val json = request("GET", path, token = token)
        val data = json.getJSONObject("data")
        val array = data.optJSONArray("transactions") ?: JSONArray()
        val list = buildList {
            for (i in 0 until array.length()) {
                add(parseTransaction(array.getJSONObject(i)))
            }
        }
        return TransactionReport(
            transactions = list,
            totalAmount = data.optDouble("total_amount", 0.0),
        )
    }

    suspend fun getCategoryTrends(
        token: String,
        fromDate: String,
        toDate: String,
        period: String,
        categoryIds: List<Long>,
    ): CategoryTrends {
        val parts = buildList {
            add("from_date=${encode(fromDate)}")
            add("to_date=${encode(toDate)}")
            add("period=${encode(period)}")
            categoryIds.forEach { add("category_ids[]=$it") }
        }
        val data = request("GET", "transaction/category-trends?${parts.joinToString("&")}", token = token)
            .getJSONObject("data")
        val rowsArray = data.optJSONArray("rows") ?: JSONArray()
        val categoriesArray = data.optJSONArray("categories") ?: JSONArray()
        return CategoryTrends(
            categories = buildList {
                for (i in 0 until categoriesArray.length()) add(parseCategory(categoriesArray.getJSONObject(i)))
            },
            rows = buildList {
                for (i in 0 until rowsArray.length()) {
                    val row = rowsArray.getJSONObject(i)
                    add(
                        CategoryTrendRow(
                            period = row.optString("period", ""),
                            categoryId = row.optLong("category_id"),
                            amount = row.optDouble("amount", 0.0),
                        )
                    )
                }
            },
        )
    }

    // ---- Telegram integration ----

    suspend fun getTelegramSettings(token: String): TelegramSettings {
        val data = request("GET", "integrations/telegram", token = token).getJSONObject("data")
        return TelegramSettings(
            httpsReady = data.optBoolean("https_ready", false),
            personal = data.optBoolean("personal", false),
            sharedConfigured = data.optBoolean("shared_configured", false),
            connected = data.optBoolean("connected", false),
            configured = data.optBoolean("configured", false),
            walletId = data.optLongOrNull("wallet_id"),
            expenseCategoryId = data.optLongOrNull("expense_category_id"),
            incomeCategoryId = data.optLongOrNull("income_category_id"),
            botUsername = if (data.isNull("bot_username")) "" else data.optString("bot_username", ""),
        )
    }

    suspend fun saveTelegramSettings(
        token: String,
        walletId: Long,
        expenseCategoryId: Long,
        incomeCategoryId: Long,
    ) {
        val body = JSONObject()
            .put("wallet_id", walletId)
            .put("expense_category_id", expenseCategoryId)
            .put("income_category_id", incomeCategoryId)
        request("POST", "integrations/telegram", token = token, body = body)
    }

    suspend fun createTelegramLink(token: String, botToken: String): TelegramLink {
        val body = JSONObject()
        if (botToken.isNotBlank()) body.put("bot_token", botToken.trim())
        val data = request("POST", "integrations/telegram/link", token = token, body = body).getJSONObject("data")
        return TelegramLink(data.optString("code", ""), data.optString("start_url", ""))
    }

    suspend fun disconnectTelegram(token: String) {
        request("DELETE", "integrations/telegram", token = token)
    }

    suspend fun createTransaction(
        token: String,
        walletId: Long,
        categoryId: Long,
        eventId: Long?,
        amount: Long,
        date: String,
        note: String,
    ): Transaction {
        val body = JSONObject()
            .put("wallet_id", walletId)
            .put("category_id", categoryId)
            .put("event_id", eventId ?: JSONObject.NULL)
            .put("amount", amount)
            .put("date", date)
            .put("note", note)
            .put("name", note)
        val json = request("POST", "transaction", token = token, body = body)
        return parseTransaction(json.getJSONObject("data"))
    }

    suspend fun updateTransaction(
        token: String,
        id: Long,
        walletId: Long,
        categoryId: Long,
        eventId: Long?,
        amount: Long,
        date: String,
        note: String,
    ): Transaction {
        val body = JSONObject()
            .put("wallet_id", walletId)
            .put("category_id", categoryId)
            .put("event_id", eventId ?: JSONObject.NULL)
            .put("amount", amount)
            .put("date", date)
            .put("note", note)
        val json = request("PUT", "transaction/$id", token = token, body = body)
        return parseTransaction(json.getJSONObject("data"))
    }

    suspend fun createTransfer(
        token: String,
        fromWalletId: Long,
        toWalletId: Long,
        amount: Long,
        date: String,
        note: String,
    ): Transaction {
        val body = JSONObject()
            .put("from_wallet_id", fromWalletId)
            .put("to_wallet_id", toWalletId)
            .put("amount", amount)
            .put("date", date)
            .put("note", note.ifBlank { "Chuyển tiền" })
        val json = request("POST", "transaction/transfer", token = token, body = body)
        return parseTransaction(json.getJSONObject("data"))
    }

    suspend fun updateTransfer(
        token: String,
        id: Long,
        fromWalletId: Long,
        toWalletId: Long,
        amount: Long,
        date: String,
        note: String,
    ): Transaction {
        val body = JSONObject()
            .put("from_wallet_id", fromWalletId)
            .put("to_wallet_id", toWalletId)
            .put("amount", amount)
            .put("date", date)
            .put("note", note.ifBlank { "Chuyển tiền" })
        val json = request("PUT", "transaction/transfer/$id", token = token, body = body)
        return parseTransaction(json.getJSONObject("data"))
    }

    suspend fun bulkDeleteTransactions(token: String, ids: List<Long>) {
        val body = JSONObject().put("ids", JSONArray(ids))
        request("DELETE", "transaction/bulk", token = token, body = body)
    }

    suspend fun completeLoan(token: String, transactionId: Long): Pair<Transaction, Transaction?> {
        val body = JSONObject().put("status", "completed")
        val json = request("PATCH", "transaction/$transactionId/status", token = token, body = body)
        val data = json.getJSONObject("data")
        val tx = parseTransaction(data.getJSONObject("transaction"))
        val repayment = data.optJSONObject("repayment")?.let(::parseTransaction)
        return tx to repayment
    }

    // ---- Budgets ----

    suspend fun getBudget(token: String, month: String): MonthlyBudget {
        val json = request("GET", "budget?month=${encode(month)}", token = token)
        return parseMonthlyBudget(json.getJSONObject("data"))
    }

    suspend fun getBudgetCategories(token: String): List<Category> {
        val json = request("GET", "budget/categories", token = token)
        val array = extractDataArray(json)
        return buildList {
            for (i in 0 until array.length()) {
                add(parseCategory(array.getJSONObject(i)))
            }
        }
    }

    suspend fun replaceBudget(token: String, month: String, items: List<Pair<Long, Long>>): MonthlyBudget {
        val itemsArray = JSONArray()
        items.forEach { (categoryId, amount) ->
            itemsArray.put(JSONObject().put("category_id", categoryId).put("amount", amount))
        }
        val body = JSONObject().put("month", month).put("items", itemsArray)
        val json = request("PUT", "budget", token = token, body = body)
        return parseMonthlyBudget(json.getJSONObject("data"))
    }

    suspend fun copyPreviousBudget(token: String, month: String): MonthlyBudget {
        val body = JSONObject().put("month", month)
        val json = request("POST", "budget/copy-previous", token = token, body = body)
        return parseMonthlyBudget(json.getJSONObject("data"))
    }

    suspend fun deleteMonthBudget(token: String, month: String) {
        request("DELETE", "budget?month=${encode(month)}", token = token)
    }

    // ---- User Data & Admin Users ----

    suspend fun resetUserData(token: String): String {
        val json = request("DELETE", "user/data", token = token)
        return json.optString("message", "Đã xoá toàn bộ dữ liệu tài chính.")
    }

    suspend fun getAdminUsers(token: String, search: String = ""): List<AdminUser> {
        val path = if (search.isBlank()) "admin/users" else "admin/users?search=${encode(search.trim())}"
        val json = request("GET", path, token = token)
        val array = extractDataArray(json)
        return buildList {
            for (i in 0 until array.length()) {
                add(parseAdminUser(array.getJSONObject(i)))
            }
        }
    }

    suspend fun createAdminUser(token: String, name: String, email: String, password: String): AdminUser {
        val body = JSONObject().put("name", name).put("email", email).put("password", password)
        val json = request("POST", "admin/users", token = token, body = body)
        return parseAdminUser(json.getJSONObject("data"))
    }

    suspend fun updateAdminUser(token: String, id: Long, name: String, email: String, password: String?): AdminUser {
        val body = JSONObject().put("name", name).put("email", email)
        if (!password.isNullOrBlank()) body.put("password", password)
        val json = request("PUT", "admin/users/$id", token = token, body = body)
        return parseAdminUser(json.getJSONObject("data"))
    }

    suspend fun deleteAdminUser(token: String, id: Long) {
        request("DELETE", "admin/users/$id", token = token)
    }

    // ---- JSON Parsers ----

    private fun extractDataArray(json: JSONObject): JSONArray {
        val data = json.opt("data")
        return when (data) {
            is JSONArray -> data
            is JSONObject -> data.optJSONArray("data") ?: data.optJSONArray("items") ?: JSONArray()
            else -> JSONArray()
        }
    }

    private fun parseWallet(obj: JSONObject): Wallet = Wallet(
        id = obj.getLong("id"),
        name = obj.optString("name", "Ví"),
        icon = obj.optString("icon", "wallet.png"),
        walletType = obj.optString("wallet_type", "cash"),
        cardReminder = obj.optJSONObject("card_reminder")?.let {
            CardReminder(it.getString("due"), it.getInt("lead"), it.optLong("amount"))
        },
        creditLimit = if (obj.isNull("credit_limit")) null else obj.optDouble("credit_limit"),
        amount = obj.optDouble("amount", 0.0),
        includeInTotal = obj.isIncludedInTotal(),
        userId = obj.optLong("user_id", 0L),
    )

    private fun parseCategory(obj: JSONObject): Category {
        val rawParent = if (obj.isNull("parent_id")) null else obj.optLong("parent_id", 0L)
        return Category(
            id = obj.getLong("id"),
            name = obj.optString("name", ""),
            type = obj.optString("type", "expense"),
            icon = obj.optString("icon", "tag"),
            parentId = rawParent?.takeIf { it > 0L },
            userId = obj.optLong("user_id", 0L),
        )
    }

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

    internal fun parseTransaction(obj: JSONObject): Transaction {
        val walletObj = obj.optJSONObject("wallet")?.let {
            WalletRef(
                id = it.getLong("id"),
                name = it.optString("name", ""),
                icon = it.optString("icon", "wallet.png"),
                walletType = it.optString("wallet_type", "cash"),
            )
        }
        val relatedWalletObj = obj.optJSONObject("related_wallet")?.let {
            WalletRef(
                id = it.getLong("id"),
                name = it.optString("name", ""),
                icon = it.optString("icon", "wallet.png"),
                walletType = it.optString("wallet_type", "cash"),
            )
        }
        val categoryObj = obj.optJSONObject("category")?.let {
            CategoryRef(
                id = it.getLong("id"),
                name = it.optString("name", ""),
                type = it.optString("type", "expense"),
                icon = it.optString("icon", "tag"),
            )
        }
        val eventObj = obj.optJSONObject("event")?.let {
            EventRef(
                id = it.getLong("id"),
                name = it.optString("name", ""),
                description = it.optStringOrNull("description"),
                startDate = it.optStringOrNull("start_date"),
                endDate = it.optStringOrNull("end_date"),
            )
        }
        return Transaction(
            id = obj.getLong("id"),
            transactionCode = obj.optStringOrNull("transaction_code"),
            note = obj.optString("note", ""),
            date = obj.optString("date", "").take(10),
            amount = obj.optDouble("amount", 0.0),
            remainingAmount = obj.optDoubleOrNull("remaining_amount"),
            status = obj.optStringOrNull("status"),
            loanType = obj.optStringOrNull("loan_type"),
            loanTransactionId = obj.optLongOrNull("loan_transaction_id"),
            walletId = obj.optLong("wallet_id", walletObj?.id ?: 0L),
            relatedWalletId = obj.optLongOrNull("related_wallet_id"),
            transactionSubtype = obj.optStringOrNull("transaction_subtype"),
            transferGroupId = obj.optStringOrNull("transfer_group_id"),
            transferDirection = obj.optStringOrNull("transfer_direction"),
            categoryId = obj.optLongOrNull("category_id"),
            eventId = eventObj?.id ?: obj.optLongOrNull("event_id"),
            wallet = walletObj,
            relatedWallet = relatedWalletObj,
            category = categoryObj,
            event = eventObj,
        )
    }

    private fun parseMonthlyBudget(data: JSONObject): MonthlyBudget {
        val array = data.optJSONArray("budgets") ?: JSONArray()
        val items = buildList {
            for (i in 0 until array.length()) {
                val obj = array.getJSONObject(i)
                val catObj = obj.optJSONObject("category") ?: JSONObject()
                add(
                    BudgetItem(
                        id = obj.optLong("id", 0L),
                        categoryId = obj.getLong("category_id"),
                        amount = obj.optDouble("amount", 0.0),
                        spent = obj.optDouble("spent", 0.0),
                        remaining = obj.optDouble("remaining", 0.0),
                        category = Category(
                            id = catObj.optLong("id", obj.getLong("category_id")),
                            name = catObj.optString("name", "Danh mục"),
                            type = catObj.optString("type", "expense"),
                            icon = catObj.optString("icon", "tag"),
                            parentId = catObj.optLongOrNull("parent_id"),
                        ),
                    )
                )
            }
        }
        return MonthlyBudget(
            month = data.optString("month", ""),
            budgets = items,
            totalBudget = data.optDouble("total_budget", 0.0),
            totalSpent = data.optDouble("total_spent", 0.0),
            totalRemaining = data.optDouble("total_remaining", 0.0),
        )
    }

    private fun parseAdminUser(obj: JSONObject): AdminUser = AdminUser(
        id = obj.getLong("id"),
        name = obj.optString("name", ""),
        email = obj.optString("email", ""),
        type = obj.optString("type", "user"),
        createdAt = obj.optStringOrNull("created_at"),
    )

    private fun JSONObject.optStringOrNull(key: String): String? =
        if (isNull(key)) null else optString(key).takeIf { it.isNotBlank() && it != "null" }

    private fun JSONObject.optLongOrNull(key: String): Long? =
        if (isNull(key)) null else optLong(key)

    private fun JSONObject.optDoubleOrNull(key: String): Double? =
        if (isNull(key)) null else optDouble(key)

    private fun encode(value: String): String = URLEncoder.encode(value, "UTF-8")

    // ---- HTTP Transport ----

    internal suspend fun request(
        method: String,
        path: String,
        token: String? = null,
        body: JSONObject? = null,
    ): JSONObject = withContext(Dispatchers.IO) {
        try {
            executeRequest(method, path, token, body)
        } catch (error: java.io.IOException) {
            if (method != "GET") throw error
            kotlinx.coroutines.delay(800L)
            executeRequest(method, path, token, body)
        }
    }

    private fun executeRequest(
        method: String,
        path: String,
        token: String?,
        body: JSONObject?,
    ): JSONObject {
        val connection = (URL(baseUrl + path).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 15_000
            readTimeout = 20_000
            setRequestProperty("Accept", "application/json")
            token?.let { setRequestProperty("Authorization", "Bearer $it") }
            if (body != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
            }
        }
        try {
            if (body != null) {
                connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            }
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
            val payload = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
            if (status == 204 || payload.isBlank()) {
                if (status in 200..299) return JSONObject()
                throw ApiException(status, "Lỗi kết nối máy chủ ($status).")
            }
            val json = runCatching { JSONObject(payload) }.getOrElse { JSONObject() }
            if (status !in 200..299) {
                throw ApiException(status, extractErrorMessage(json, status))
            }
            return json
        } finally {
            connection.disconnect()
        }
    }

    private fun extractErrorMessage(json: JSONObject, status: Int): String {
        val errorsObj = json.optJSONObject("errors")
        if (errorsObj != null) {
            val keys = errorsObj.keys()
            while (keys.hasNext()) {
                val key = keys.next()
                val arr = errorsObj.optJSONArray(key)
                if (arr != null && arr.length() > 0) {
                    val first = arr.optString(0)
                    if (first.isNotBlank()) return first
                }
            }
        }
        val msg = json.optString("message", "")
        return if (msg.isNotBlank()) msg else "Lỗi kết nối máy chủ ($status)."
    }
}
