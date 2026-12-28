package com.example.wallet

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import com.example.wallet.data.local.PendingTransactionStore
import com.example.wallet.data.local.PendingTransactionSyncer
import com.example.wallet.data.local.SessionStore
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

private const val OFFLINE_SYNC_JOB_ID = 8103

/** Schedules a network-constrained background retry for queued offline transactions. */
fun Context.scheduleOfflineSync() {
    val scheduler = getSystemService(JobScheduler::class.java)
    val session = SessionStore(this).loadSession()
    val pending = session?.let { PendingTransactionStore(this).load(it.id) }.orEmpty()
    if (session == null || pending.isEmpty()) {
        scheduler.cancel(OFFLINE_SYNC_JOB_ID)
        return
    }
    if (scheduler.getPendingJob(OFFLINE_SYNC_JOB_ID) == null) {
        val job = JobInfo.Builder(
            OFFLINE_SYNC_JOB_ID,
            ComponentName(this, OfflineSyncJob::class.java),
        )
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
            .setMinimumLatency(0L)
            .setPersisted(true)
            .build()
        runCatching { scheduler.schedule(job) }
    }
}

class OfflineSyncJob : JobService() {
    private var work: Job? = null

    override fun onStartJob(params: JobParameters): Boolean {
        work = CoroutineScope(Dispatchers.Main).launch {
            val retry = try {
                val session = SessionStore(this@OfflineSyncJob).loadSession()
                if (session == null) {
                    false
                } else {
                    val result = PendingTransactionSyncer.sync(
                        token = session.token,
                        userId = session.id,
                        store = PendingTransactionStore(this@OfflineSyncJob),
                    )
                    result.retryLater
                }
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                true
            }
            jobFinished(params, retry)
        }
        return true
    }

    override fun onStopJob(params: JobParameters): Boolean {
        work?.cancel()
        return true
    }
}
