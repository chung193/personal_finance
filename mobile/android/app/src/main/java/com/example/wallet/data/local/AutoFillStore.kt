package com.example.wallet.data.local

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import com.example.wallet.data.model.AutoFillDraft
import org.json.JSONArray
import org.json.JSONObject

/**
 * Local queue of transaction drafts parsed from banking notifications.
 * Only the parsed draft is stored on-device; raw notification text never leaves the phone.
 */
class AutoFillStore(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun isEnabled(): Boolean = prefs.getBoolean(KEY_ENABLED, true)

    fun setEnabled(enabled: Boolean) {
        prefs.edit { putBoolean(KEY_ENABLED, enabled) }
    }

    fun loadPending(): List<AutoFillDraft> = synchronized(lock) {
        val raw = prefs.getString(KEY_PENDING, null) ?: return@synchronized emptyList()
        return@synchronized runCatching {
            val array = JSONArray(raw)
            val result = mutableListOf<AutoFillDraft>()
            for (i in 0 until array.length()) {
                val obj = array.optJSONObject(i) ?: continue
                val id = obj.optString("id", "")
                val amount = obj.optLong("amount", 0L)
                if (id.isBlank() || amount <= 0L) continue
                result.add(
                    AutoFillDraft(
                        id = id,
                        packageName = obj.optString("packageName", ""),
                        appName = obj.optString("appName", ""),
                        amount = amount,
                        type = obj.optString("type", "expense").let {
                            if (it == "income") "income" else "expense"
                        },
                        note = obj.optString("note", ""),
                        date = obj.optString("date", ""),
                        createdAt = obj.optLong("createdAt", 0L),
                    )
                )
            }
            result
        }.getOrDefault(emptyList())
    }

    /**
     * Adds a draft unless the same notification content was already consumed recently.
     * Returns true when a new draft was queued.
     */
    fun enqueue(draft: AutoFillDraft, signature: String, nowMillis: Long): Boolean = synchronized(lock) {
        val seen = loadSeen()
        val recentThreshold = nowMillis - DEDUPE_WINDOW_MS
        val recent = seen.filterValues { it >= recentThreshold }.toMutableMap()
        if (recent.containsKey(signature)) return@synchronized false

        val existing = loadPending()
            .filterNot {
                it.packageName == draft.packageName &&
                    it.amount == draft.amount &&
                    it.type == draft.type &&
                    it.note == draft.note
            }
        val next = (existing + draft).takeLast(MAX_PENDING)
        writePending(next)
        recent[signature] = nowMillis
        writeSeen(recent)
        true
    }

    fun removePending(id: String): List<AutoFillDraft> = synchronized(lock) {
        val next = loadPending().filterNot { it.id == id }
        writePending(next)
        next
    }

    fun clearPending(): List<AutoFillDraft> = synchronized(lock) {
        writePending(emptyList())
        emptyList()
    }

    fun registerListener(listener: SharedPreferences.OnSharedPreferenceChangeListener) {
        prefs.registerOnSharedPreferenceChangeListener(listener)
    }

    fun unregisterListener(listener: SharedPreferences.OnSharedPreferenceChangeListener) {
        prefs.unregisterOnSharedPreferenceChangeListener(listener)
    }

    private fun loadSeen(): Map<String, Long> {
        val raw = prefs.getString(KEY_SEEN, null) ?: return emptyMap()
        return runCatching {
            val obj = JSONObject(raw)
            buildMap {
                val keys = obj.keys()
                while (keys.hasNext()) {
                    val key = keys.next()
                    put(key, obj.optLong(key, 0L))
                }
            }
        }.getOrDefault(emptyMap())
    }

    private fun writePending(drafts: List<AutoFillDraft>) {
        val array = JSONArray()
        drafts.forEach { draft ->
            array.put(
                JSONObject()
                    .put("id", draft.id)
                    .put("packageName", draft.packageName)
                    .put("appName", draft.appName)
                    .put("amount", draft.amount)
                    .put("type", draft.type)
                    .put("note", draft.note)
                    .put("date", draft.date)
                    .put("createdAt", draft.createdAt)
            )
        }
        prefs.edit { putString(KEY_PENDING, array.toString()) }
    }

    private fun writeSeen(seen: Map<String, Long>) {
        val obj = JSONObject()
        seen.forEach { (key, value) -> obj.put(key, value) }
        prefs.edit { putString(KEY_SEEN, obj.toString()) }
    }

    companion object {
        const val PREFS_NAME = "wallet_auto_fill"
        const val KEY_ENABLED = "enabled"
        const val KEY_PENDING = "pending"
        const val KEY_SEEN = "seen"
        private const val MAX_PENDING = 20
        private const val DEDUPE_WINDOW_MS = 5 * 60 * 1000L
        private val lock = Any()
    }
}
