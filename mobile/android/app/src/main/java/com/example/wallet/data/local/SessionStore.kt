package com.example.wallet.data.local

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import com.example.wallet.data.model.AppLanguage
import com.example.wallet.data.model.SplitEvent
import com.example.wallet.data.model.SplitExpense
import com.example.wallet.data.model.SplitMember
import com.example.wallet.data.model.ThemePreference
import com.example.wallet.data.model.UserSession
import org.json.JSONArray
import org.json.JSONObject

class SessionStore(context: Context) {
    private val prefs: SharedPreferences =
        context.getSharedPreferences("wallet_session", Context.MODE_PRIVATE)

    fun loadSession(): UserSession? {
        val token = prefs.getString("token", null) ?: return null
        if (token.isBlank()) return null
        return UserSession(
            token = token,
            id = prefs.getLong("user_id", 0L),
            name = prefs.getString("name", "") ?: "",
            email = prefs.getString("email", "") ?: "",
            type = prefs.getString("user_type", "user") ?: "user",
        )
    }

    fun saveSession(session: UserSession) {
        prefs.edit {
            putString("token", session.token)
            putLong("user_id", session.id)
            putString("name", session.name)
            putString("email", session.email)
            putString("user_type", session.type)
        }
    }

    fun clearSession() {
        prefs.edit {
            remove("token")
            remove("user_id")
            remove("name")
            remove("email")
            remove("user_type")
        }
    }

    fun loadThemePreference(): ThemePreference =
        ThemePreference.fromKey(prefs.getString("theme_preference", ThemePreference.SYSTEM.key))

    fun saveThemePreference(theme: ThemePreference) {
        prefs.edit { putString("theme_preference", theme.key) }
    }

    fun loadLanguage(): AppLanguage =
        AppLanguage.fromKey(prefs.getString("language", AppLanguage.VI.key))

    fun saveLanguage(language: AppLanguage) {
        prefs.edit { putString("language", language.key) }
    }

    fun loadSeenNotificationKeys(userId: Long): Set<String> =
        prefs.getStringSet("seen_notifications_v1_$userId", emptySet()).orEmpty().toSet()

    fun saveSeenNotificationKeys(userId: Long, keys: Set<String>) {
        prefs.edit { putStringSet("seen_notifications_v1_$userId", keys.toSet()) }
    }

    fun loadSplitEvents(): List<SplitEvent> {
        val raw = prefs.getString("split_events_v1", null) ?: return emptyList()
        return runCatching {
            val array = JSONArray(raw)
            buildList {
                for (i in 0 until array.length()) {
                    val obj = array.getJSONObject(i)
                    val membersJson = obj.optJSONArray("members") ?: JSONArray()
                    val members = buildList {
                        for (m in 0 until membersJson.length()) {
                            val mo = membersJson.getJSONObject(m)
                            add(SplitMember(mo.getString("id"), mo.getString("name")))
                        }
                    }
                    val expensesJson = obj.optJSONArray("expenses") ?: JSONArray()
                    val expenses = buildList {
                        for (e in 0 until expensesJson.length()) {
                            val eo = expensesJson.getJSONObject(e)
                            add(
                                SplitExpense(
                                    id = eo.getString("id"),
                                    description = eo.getString("description"),
                                    amount = eo.getLong("amount"),
                                    payerId = eo.optString("payerId", members.firstOrNull()?.id.orEmpty()),
                                    createdAt = eo.optString("createdAt", ""),
                                )
                            )
                        }
                    }
                    add(
                        SplitEvent(
                            id = obj.getString("id"),
                            name = obj.getString("name"),
                            createdAt = obj.optString("createdAt", ""),
                            members = members,
                            expenses = expenses,
                        )
                    )
                }
            }
        }.getOrDefault(emptyList())
    }

    fun saveSplitEvents(events: List<SplitEvent>) {
        val array = JSONArray()
        events.forEach { event ->
            val obj = JSONObject()
                .put("id", event.id)
                .put("name", event.name)
                .put("createdAt", event.createdAt)
            val membersArray = JSONArray()
            event.members.forEach { member ->
                membersArray.put(JSONObject().put("id", member.id).put("name", member.name))
            }
            val expensesArray = JSONArray()
            event.expenses.forEach { expense ->
                expensesArray.put(
                    JSONObject()
                        .put("id", expense.id)
                        .put("description", expense.description)
                        .put("amount", expense.amount)
                        .put("payerId", expense.payerId)
                        .put("createdAt", expense.createdAt)
                )
            }
            obj.put("members", membersArray)
            obj.put("expenses", expensesArray)
            array.put(obj)
        }
        prefs.edit { putString("split_events_v1", array.toString()) }
    }
}
