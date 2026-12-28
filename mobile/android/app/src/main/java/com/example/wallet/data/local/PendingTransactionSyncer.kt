package com.example.wallet.data.local

import com.example.wallet.data.remote.ApiClient
import com.example.wallet.data.remote.ApiException
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.io.IOException

data class PendingSyncResult(
    val syncedCount: Int,
    val droppedCount: Int,
    val remaining: List<PendingTransaction>,
    val authExpired: Boolean = false,
    val retryLater: Boolean = false,
    val errorMessage: String? = null,
)

/**
 * Shared sync routine used by both the in-app reconnect handler and the background job.
 * A single process-wide mutex prevents two callers from posting the same queued transaction twice.
 */
object PendingTransactionSyncer {
    private val mutex = Mutex()

    suspend fun sync(token: String, userId: Long, store: PendingTransactionStore): PendingSyncResult =
        mutex.withLock {
            var synced = 0
            var dropped = 0
            var authExpired = false
            var retryLater = false
            var errorMessage: String? = null

            val pending = store.load(userId)
            for (tx in pending) {
                try {
                    ApiClient.createTransaction(
                        token = token,
                        walletId = tx.walletId,
                        categoryId = tx.categoryId,
                        eventId = tx.eventId,
                        amount = tx.amount,
                        date = tx.date,
                        note = tx.note,
                    )
                    store.remove(userId, tx.localId)
                    synced++
                } catch (e: IOException) {
                    retryLater = true
                    errorMessage = e.message
                    break
                } catch (e: ApiException) {
                    if (e.code == 401) {
                        authExpired = true
                        break
                    }
                    if (e.code == 408 || e.code == 429 || e.code >= 500) {
                        retryLater = true
                        errorMessage = e.message
                        break
                    }
                    // Transaction was rejected (for example the wallet/category no longer exists).
                    // Drop it so it does not block the rest of the queue forever.
                    store.remove(userId, tx.localId)
                    dropped++
                    errorMessage = e.message
                } catch (e: Exception) {
                    retryLater = true
                    errorMessage = e.message
                    break
                }
            }

            PendingSyncResult(
                syncedCount = synced,
                droppedCount = dropped,
                remaining = store.load(userId),
                authExpired = authExpired,
                retryLater = retryLater,
                errorMessage = errorMessage,
            )
        }
}
