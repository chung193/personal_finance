package com.example.wallet

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

private const val RELEASES_API = "https://api.github.com/repos/chung193/personal_finance/releases/latest"
private data class AppRelease(val versionCode: Int, val versionName: String, val downloadUrl: String)

@Composable
fun AppUpdatePrompt() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var release by remember { mutableStateOf<AppRelease?>(null) }
    var downloadedApk by remember { mutableStateOf<File?>(null) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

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
            runCatching { install(apk) }.onFailure { error = "Không mở được trình cài đặt. Hãy thử cài APK đã tải trong thư mục ứng dụng." }
        } else if (apk != null) {
            error = "Android chưa cho phép cài ứng dụng này. Bật quyền cài ứng dụng không rõ nguồn gốc rồi thử lại."
        }
    }

    LaunchedEffect(Unit) { release = withContext(Dispatchers.IO) { fetchAppUpdate(context) } }

    release?.let { available ->
        AlertDialog(
            onDismissRequest = { if (!busy) release = null },
            title = { Text("Có phiên bản mới") },
            text = {
                androidx.compose.foundation.layout.Column {
                    Text("Wallet ${available.versionName} đã sẵn sàng. Tải bản cập nhật rồi xác nhận cài đặt của Android.")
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
                                permissionLauncher.launch(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}")))
                            } else install(apk)
                        } catch (exception: Exception) {
                            error = exception.message ?: "Không tải được bản cập nhật. Vui lòng thử lại sau."
                        } finally { busy = false }
                    }
                }) { Text(if (busy) "Đang tải…" else "Tải và cài đặt") }
            },
            dismissButton = { TextButton(enabled = !busy, onClick = { release = null }) { Text("Để sau") } },
        )
    }
}

private fun fetchAppUpdate(context: Context): AppRelease? {
    val connection = (URL(RELEASES_API).openConnection() as HttpURLConnection).apply {
        connectTimeout = 5_000
        readTimeout = 5_000
        setRequestProperty("Accept", "application/vnd.github+json")
        setRequestProperty("User-Agent", "Wallet-Android")
    }
    return try {
        if (connection.responseCode !in 200..299) return null
        val release = JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
        if (release.optBoolean("draft") || release.optBoolean("prerelease")) return null
        val assets = release.optJSONArray("assets") ?: return null
        val apk = (0 until assets.length()).asSequence().mapNotNull(assets::optJSONObject)
            .firstOrNull { it.optString("name") == "app-release.apk" } ?: return null
        val tag = release.optString("tag_name")
        val versionParts = Regex("(?:v)?(\\d+)(?:\\.(\\d+))?(?:\\.(\\d+))?").matchEntire(tag)?.groupValues ?: return null
        val remoteVersion = if (versionParts[2].isNullOrBlank() && versionParts[3].isNullOrBlank()) {
            versionParts[1].toLongOrNull()
        } else {
            val major = versionParts[1].toLongOrNull() ?: return null
            val minor = versionParts[2].takeUnless { it.isNullOrBlank() }?.toLongOrNull() ?: 0L
            val patch = versionParts[3].takeUnless { it.isNullOrBlank() }?.toLongOrNull() ?: 0L
            major * 1_000_000L + minor * 1_000L + patch
        } ?: return null
        val installedVersion = if (Build.VERSION.SDK_INT >= 28) {
            context.packageManager.getPackageInfo(context.packageName, 0).longVersionCode
        } else {
            @Suppress("DEPRECATION")
            context.packageManager.getPackageInfo(context.packageName, 0).versionCode.toLong()
        }
        if (remoteVersion <= installedVersion) return null
        AppRelease(remoteVersion.toInt(), tag, apk.getString("browser_download_url"))
    } catch (_: Exception) {
        null
    } finally { connection.disconnect() }
}

private fun downloadApk(context: Context, release: AppRelease): File {
    val directory = File(context.cacheDir, "updates").apply { mkdirs() }
    val apk = File(directory, "wallet-${release.versionCode}.apk")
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
