package com.example.wallet

import android.app.Notification
import android.content.Context
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import com.example.wallet.core.BankNotificationParser
import com.example.wallet.data.local.AutoFillStore
import java.nio.charset.StandardCharsets
import java.util.UUID

/**
 * Listens for balance-change notifications from MoMo / banking apps when the user has granted
 * notification access. Parsed drafts are queued locally and picked up by the transaction form.
 */
class NotificationReaderService : NotificationListenerService() {

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        val notification = sbn?.notification ?: return
        val context = applicationContext
        val store = AutoFillStore(context)
        if (!store.isEnabled()) return
        if (sbn.packageName == packageName) return

        val flags = notification.flags
        if (flags and Notification.FLAG_GROUP_SUMMARY != 0) return
        if (flags and Notification.FLAG_ONGOING_EVENT != 0) return

        val extras = notification.extras ?: return
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
        val textParts = listOfNotNull(
            extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString(),
            extras.getCharSequence(Notification.EXTRA_TEXT)?.toString(),
            extras.getCharSequence(Notification.EXTRA_SUB_TEXT)?.toString(),
            extras.getCharSequence(Notification.EXTRA_SUMMARY_TEXT)?.toString(),
        ).map { it.trim() }.filter { it.isNotEmpty() }.distinct()
        val text = textParts.joinToString(" ")
        if (title.isBlank() && text.isBlank()) return

        val appLabel = runCatching {
            val info = packageManager.getApplicationInfo(sbn.packageName, 0)
            packageManager.getApplicationLabel(info).toString()
        }.getOrDefault(sbn.packageName)
        if (!BankNotificationParser.isFinanceNotificationApp(sbn.packageName, appLabel)) return

        val draft = BankNotificationParser.parse(
            packageName = sbn.packageName,
            appName = appLabel,
            title = title,
            text = text,
        ) ?: return

        val signature = signature(sbn.packageName, title, text)
        val now = System.currentTimeMillis()
        store.enqueue(draft, signature, now)
    }

    private fun signature(packageName: String, title: String, text: String): String {
        val raw = "$packageName|$title|$text".toByteArray(StandardCharsets.UTF_8)
        return UUID.nameUUIDFromBytes(raw).toString()
    }
}
