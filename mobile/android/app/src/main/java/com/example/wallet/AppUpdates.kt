package com.example.wallet

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import android.util.Log
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import com.example.wallet.ui.i18n.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

private const val TAG = "AppUpdates"
private const val RELEASES_API = "https://api.github.com/repos/chung193/personal_finance/releases/latest"
private const val RELEASE_APK_NAME = "app-release.apk"
private const val RECHECK_THROTTLE_MS = 60_000L

private data class AppRelease(val label: String, val downloadUrl: String)

internal data class SemanticVersion(val major: Long, val minor: Long, val patch: Long) :
    Comparable<SemanticVersion> {
    override fun compareTo(other: SemanticVersion): Int =
        compareValuesBy(this, other, { it.major }, { it.minor }, { it.patch })
}

internal fun parseSemanticVersion(raw: String): SemanticVersion? {
    val clean = raw.trim().removePrefix("v").removePrefix("V")
    val match = Regex("""(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:[-+](\S+))?""").matchEntire(clean) ?: return null
    val major = match.groupValues[1].toLongOrNull() ?: return null
    val minor = match.groupValues[2].takeIf { it.isNotEmpty() }?.toLongOrNull() ?: 0L
    val patch = match.groupValues[3].takeIf { it.isNotEmpty() }?.toLongOrNull() ?: 0L
    return SemanticVersion(major, minor, patch)
}

/**
 * A release tag can be either an integer build number (v2) compared against Gradle's versionCode,
 * or a semantic version (v1.1.0) compared against the installed versionName.
 */
internal fun isReleaseNewerThanInstalled(
    tag: String,
    installedVersionCode: Long,
    installedVersionName: String?,
): Boolean {
    val clean = tag.trim().removePrefix("v").removePrefix("V")
    val integerTag = Regex("""\d+""").matchEntire(clean)
    if (integerTag != null) {
        val remoteCode = integerTag.value.toLongOrNull() ?: return false
        return remoteCode > installedVersionCode
    }
    val remoteVersion = parseSemanticVersion(tag) ?: return false
    val installedVersion = parseSemanticVersion(installedVersionName.orEmpty())
    if (installedVersion != null) return remoteVersion > installedVersion
    val encoded = remoteVersion.major * 1_000_000L + remoteVersion.minor * 1_000L + remoteVersion.patch
    return encoded > installedVersionCode
}

@Composable
fun AppUpdatePrompt() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val lifecycleOwner = LocalLifecycleOwner.current
    var release by remember { mutableStateOf<AppRelease?>(null) }
    var dismissedLabel by remember { mutableStateOf<String?>(null) }
    var downloadedApk by remember { mutableStateOf<File?>(null) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var checkSignal by remember { mutableIntStateOf(0) }
    var lastCheckAt by remember { mutableLongStateOf(0L) }

    fun install(file: File) {
        val apkUri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(apkUri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }

    val permissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        val apk = downloadedApk
        if (apk != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && context.packageManager.canRequestPackageInstalls()) {
            runCatching { install(apk) }.onFailure {
                error = "Không mở được trình cài đặt. Hãy thử cài APK đã tải trong thư mục ứng dụng."
            }
        } else if (apk != null) {
            error = "Android chưa cho phép cài ứng dụng này. Bật quyền cài ứng dụng không rõ nguồn gốc rồi thử lại."
        }
    }

    LaunchedEffect(checkSignal) {
        val now = SystemClock.elapsedRealtime()
        if (lastCheckAt != 0L && now - lastCheckAt < RECHECK_THROTTLE_MS) return@LaunchedEffect
        lastCheckAt = now
        val fetched = withContext(Dispatchers.IO) { fetchAppUpdate(context) }
        if (fetched != null && fetched.label != dismissedLabel) {
            release = fetched
        }
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                checkSignal++
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    release?.let { available ->
        AlertDialog(
            onDismissRequest = {
                if (!busy) {
                    dismissedLabel = available.label
                    release = null
                }
            },
            title = { Text("Có phiên bản mới") },
            text = {
                androidx.compose.foundation.layout.Column {
                    Text("Wallet ${available.label} đã sẵn sàng. Tải bản cập nhật rồi xác nhận cài đặt của Android.")
                    if (busy) CircularProgressIndicator(modifier = Modifier.padding(top = 16.dp))
                    error?.let { Text(it, color = androidx.compose.material3.MaterialTheme.colorScheme.error) }
                }
            },
            confirmButton = {
                TextButton(enabled = !busy, onClick = {
                    busy = true
                    error = null
                    scope.launch {
                        try {
                            val apk = withContext(Dispatchers.IO) { downloadApk(context, available) }
                            downloadedApk = apk
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !context.packageManager.canRequestPackageInstalls()) {
                                permissionLauncher.launch(
                                    Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
                                )
                            } else install(apk)
                        } catch (exception: Exception) {
                            error = exception.message ?: "Không tải được bản cập nhật. Vui lòng thử lại sau."
                        } finally { busy = false }
                    }
                }) { Text(if (busy) "Đang tải…" else "Tải và cài đặt") }
            },
            dismissButton = {
                TextButton(enabled = !busy, onClick = {
                    dismissedLabel = available.label
                    release = null
                }) { Text("Để sau") }
            },
        )
    }
}

private fun installedPackageInfo(context: Context) =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        context.packageManager.getPackageInfo(context.packageName, PackageManager.PackageInfoFlags.of(0))
    } else {
        @Suppress("DEPRECATION")
        context.packageManager.getPackageInfo(context.packageName, 0)
    }

private fun fetchAppUpdate(context: Context): AppRelease? {
    val connection = (URL(RELEASES_API).openConnection() as HttpURLConnection).apply {
        connectTimeout = 5_000
        readTimeout = 5_000
        useCaches = false
        setRequestProperty("Accept", "application/vnd.github+json")
        setRequestProperty("Cache-Control", "no-cache")
        setRequestProperty("User-Agent", "Wallet-Android")
    }
    return try {
        val responseCode = connection.responseCode
        if (responseCode !in 200..299) {
            Log.w(TAG, "GitHub releases API returned HTTP $responseCode (private repo or no published release?)")
            return null
        }
        val release = JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
        if (release.optBoolean("draft") || release.optBoolean("prerelease")) {
            Log.i(TAG, "Latest release is a draft or prerelease; skipping")
            return null
        }
        val tag = release.optString("tag_name").trim()
        val packageInfo = installedPackageInfo(context)
        val installedVersionCode = if (Build.VERSION.SDK_INT >= 28) {
            packageInfo.longVersionCode
        } else {
            @Suppress("DEPRECATION")
            packageInfo.versionCode.toLong()
        }
        val installedVersionName = packageInfo.versionName
        if (tag.isBlank() || parseSemanticVersion(tag) == null) {
            Log.w(TAG, "Release tag '$tag' is not recognized as v<versionCode> or a semantic version")
            return null
        }
        if (!isReleaseNewerThanInstalled(tag, installedVersionCode, installedVersionName)) {
            Log.i(TAG, "Release $tag is not newer than installed $installedVersionName ($installedVersionCode)")
            return null
        }
        val assets = release.optJSONArray("assets") ?: return null
        val candidates = (0 until assets.length()).mapNotNull(assets::optJSONObject)
        val apk = candidates.firstOrNull { it.optString("name") == RELEASE_APK_NAME }
            ?: candidates.firstOrNull { it.optString("name").endsWith(".apk", ignoreCase = true) }
        if (apk == null) {
            Log.w(TAG, "Release $tag has no APK asset (expected $RELEASE_APK_NAME)")
            return null
        }
        AppRelease(tag, apk.getString("browser_download_url"))
    } catch (exception: Exception) {
        Log.w(TAG, "Unable to check for updates", exception)
        null
    } finally {
        connection.disconnect()
    }
}

private fun downloadApk(context: Context, release: AppRelease): File {
    val directory = File(context.cacheDir, "updates").apply { mkdirs() }
    val safeName = release.label.replace(Regex("[^A-Za-z0-9._-]"), "_")
    val apk = File(directory, "wallet-$safeName.apk")
    val connection = (URL(release.downloadUrl).openConnection() as HttpURLConnection).apply {
        connectTimeout = 15_000
        readTimeout = 30_000
        instanceFollowRedirects = true
        setRequestProperty("User-Agent", "Wallet-Android")
    }
    try {
        if (connection.responseCode !in 200..299) error("Tải APK thất bại (HTTP ${connection.responseCode}).")
        connection.inputStream.use { input -> apk.outputStream().use { output -> input.copyTo(output) } }
        if (apk.length() < 1_000_000L) error("Tệp cập nhật tải về không hợp lệ.")
        return apk
    } catch (exception: Exception) {
        apk.delete()
        throw exception
    } finally { connection.disconnect() }
}
