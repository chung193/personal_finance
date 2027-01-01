package com.example.wallet

import android.Manifest
import android.app.*
import android.app.job.*
import android.content.*
import android.content.pm.PackageManager
import android.os.Build
import com.example.wallet.data.local.SessionStore
import com.example.wallet.data.remote.ApiClient
import com.example.wallet.data.remote.ApiException
import com.example.wallet.ui.i18n.AppStrings
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import kotlinx.coroutines.*
import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId

private const val PERIODIC = 8101
private const val SYNC = 8102
private const val CHANNEL = "payment_deadlines"
private const val TAG = "payment:"

fun Context.paymentSync() {
    val scheduler = getSystemService(JobScheduler::class.java)
    fun builder(id: Int) = JobInfo.Builder(id, ComponentName(this, PaymentJob::class.java))
        .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
    if (SessionStore(this).loadSession() == null) {
        scheduler.cancel(PERIODIC)
        scheduler.cancel(SYNC)
        val manager = getSystemService(NotificationManager::class.java)
        manager.activeNotifications.filter { it.tag?.startsWith(TAG) == true }.forEach { manager.cancel(it.tag, it.id) }
        return
    }
    if (scheduler.getPendingJob(PERIODIC) == null) {
        scheduler.schedule(builder(PERIODIC).setPeriodic(4 * 3600000L).setPersisted(true).build())
    }
    scheduler.schedule(builder(SYNC).setMinimumLatency(0).build())
}

class PaymentMessaging : FirebaseMessagingService() {
    override fun onNewToken(token: String) = paymentSync()
    override fun onMessageReceived(message: RemoteMessage) {
        if (message.data["sync"] == "payments") paymentSync()
    }
}

class PaymentJob : JobService() {
    private val jobs = mutableMapOf<Int, Job>()

    override fun onStartJob(params: JobParameters): Boolean {
        jobs[params.jobId] = CoroutineScope(Dispatchers.Main).launch {
            val retry = try {
                sync()
                false
            } catch (e: CancellationException) {
                throw e
            } catch (e: ApiException) {
                e.code >= 500 || e.code == 429
            } catch (_: Exception) {
                true
            }
            jobs.remove(params.jobId)
            jobFinished(params, retry)
        }
        return true
    }

    override fun onStopJob(params: JobParameters): Boolean {
        jobs.remove(params.jobId)?.cancel()
        return true
    }

    private suspend fun sync() {
        val session = SessionStore(this).loadSession() ?: return
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        val language = SessionStore(this).loadLanguage()
        val manager = getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(
                CHANNEL,
                AppStrings.translate("Hạn trả thẻ và gia hạn", language),
                NotificationManager.IMPORTANCE_HIGH,
            )
        )
        if (!manager.areNotificationsEnabled() || manager.getNotificationChannel(CHANNEL).importance == NotificationManager.IMPORTANCE_NONE) return
        val due = ApiClient.getNotifications(session.token).filter { it.type in setOf("subscription", "credit_card") }
        if (SessionStore(this).loadSession()?.token != session.token) return
        val prefs = getSharedPreferences("payments", MODE_PRIVATE)
        val today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).toString()
        val tags = due.map { TAG + session.id + ":" + it.id }.toSet()
        manager.activeNotifications.filter { it.tag?.startsWith(TAG) == true && it.tag !in tags }
            .forEach { manager.cancel(it.tag, it.id) }
        val open = PendingIntent.getActivity(this, 7, Intent(this, MainActivity::class.java)
            .putExtra("payments", true), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        due.forEach { item ->
            val tag = TAG + session.id + ":" + item.id
            if (prefs.getString(tag, null) != today) {
                val title = AppStrings.translate(item.title, language)
                val message = AppStrings.translate(item.message, language)
                manager.notify(tag, 7, Notification.Builder(this, CHANNEL)
                    .setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(title)
                    .setContentText(message).setStyle(Notification.BigTextStyle().bigText(message))
                    .setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(open).setAutoCancel(true).build())
                prefs.edit().putString(tag, today).apply()
            }
        }
        if (FirebaseApp.getApps(this).isNotEmpty()) {
            val token = withContext(Dispatchers.IO) {
                com.google.android.gms.tasks.Tasks.await(FirebaseMessaging.getInstance().token, 20, java.util.concurrent.TimeUnit.SECONDS)
            }
            if (SessionStore(this).loadSession()?.token == session.token) {
                ApiClient.request("POST", "push-device", session.token, JSONObject().put("token", token))
            }
        }
    }
}
