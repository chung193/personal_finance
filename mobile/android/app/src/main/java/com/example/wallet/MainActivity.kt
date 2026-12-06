package com.example.wallet

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.example.wallet.ui.theme.WalletTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { WalletTheme { WalletApp() } }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WalletApp() {
    val context = LocalContext.current
    val preferences = remember { context.getSharedPreferences("finance_mobile", android.content.Context.MODE_PRIVATE) }
    val defaultWebAppUrl = if (BuildConfig.DEBUG) "http://10.0.2.2:5173" else ""
    var appUrl by rememberSaveable { mutableStateOf(preferences.getString("web_app_url", defaultWebAppUrl).orEmpty()) }
    var urlDraft by rememberSaveable { mutableStateOf(appUrl) }
    var showSettings by rememberSaveable { mutableStateOf(appUrl.isBlank()) }
    var urlInvalid by rememberSaveable { mutableStateOf(false) }
    var webView by remember { mutableStateOf<WebView?>(null) }
    var fileCallback by remember { mutableStateOf<ValueCallback<Array<Uri>>?>(null) }
    var pageProgress by remember { mutableIntStateOf(0) }
    var pageError by remember { mutableStateOf<String?>(null) }

    val filePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        fileCallback?.onReceiveValue(uri?.let { arrayOf(it) })
        fileCallback = null
    }

    fun saveUrl(): Boolean {
        val normalized = urlDraft.trim().trimEnd('/')
        val parsed = Uri.parse(normalized)
        if (parsed.scheme !in listOf("http", "https") || parsed.host.isNullOrBlank()) {
            urlInvalid = true
            return false
        }
        appUrl = normalized
        urlDraft = normalized
        preferences.edit().putString("web_app_url", normalized).apply()
        pageError = null
        urlInvalid = false
        showSettings = false
        return true
    }

    BackHandler(enabled = webView?.canGoBack() == true) { webView?.goBack() }

    if (appUrl.isBlank()) {
        ServerSetup(value = urlDraft, onValueChange = { urlDraft = it }, onSave = { saveUrl() })
        return
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Personal Finance") },
                actions = {
                    TextButton(onClick = { webView?.reload(); pageError = null }) { Text("Tải lại") }
                    TextButton(onClick = { urlDraft = appUrl; showSettings = true }) { Text("Máy chủ") }
                },
            )
        },
    ) { contentPadding ->
        Box(Modifier.fillMaxSize().padding(contentPadding)) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { viewContext ->
                    WebView(viewContext).apply {
                        webView = this
                        setBackgroundColor(android.graphics.Color.TRANSPARENT)
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        settings.allowFileAccess = false
                        settings.allowContentAccess = true
                        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                        settings.javaScriptCanOpenWindowsAutomatically = false
                        settings.setSupportMultipleWindows(false)
                        CookieManager.getInstance().setAcceptCookie(true)
                        CookieManager.getInstance().setAcceptThirdPartyCookies(this, false)

                        webViewClient = object : WebViewClient() {
                            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                                val uri = request.url
                                if (sameOrigin(uri, Uri.parse(appUrl))) return false
                                return openExternalLink(context, uri)
                            }

                            override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) {
                                pageError = null
                                pageProgress = 0
                            }

                            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                                if (request.isForMainFrame) {
                                    pageError = "Không kết nối được máy chủ. Kiểm tra URL và kết nối mạng rồi thử lại."
                                }
                            }
                        }

                        webChromeClient = object : WebChromeClient() {
                            override fun onProgressChanged(view: WebView, newProgress: Int) {
                                pageProgress = newProgress
                            }

                            override fun onShowFileChooser(
                                webView: WebView,
                                filePathCallback: ValueCallback<Array<Uri>>,
                                fileChooserParams: FileChooserParams,
                            ): Boolean {
                                fileCallback?.onReceiveValue(null)
                                fileCallback = filePathCallback
                                return try {
                                    filePicker.launch("*/*")
                                    true
                                } catch (_: Exception) {
                                    fileCallback = null
                                    false
                                }
                            }
                        }
                    }
                },
                update = { view ->
                    if (view.tag != appUrl) {
                        view.tag = appUrl
                        view.loadUrl(appUrl)
                    }
                },
                onRelease = { view ->
                    fileCallback?.onReceiveValue(null)
                    view.stopLoading()
                    view.destroy()
                    webView = null
                },
            )

            if (pageProgress in 1..99) CircularProgressIndicator(Modifier.align(Alignment.Center))

            pageError?.let { message ->
                Column(
                    modifier = Modifier.align(Alignment.Center).widthIn(max = 360.dp).padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Text(message, style = MaterialTheme.typography.bodyLarge)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { pageError = null; webView?.reload() }) { Text("Thử lại") }
                        TextButton(onClick = { urlDraft = appUrl; showSettings = true }) { Text("Cấu hình URL") }
                    }
                }
            }
        }
    }

    if (showSettings) {
        AlertDialog(
            onDismissRequest = { showSettings = false },
            title = { Text("Địa chỉ ứng dụng") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    ServerUrlField(urlDraft, { urlDraft = it; urlInvalid = false }, urlInvalid)
                    if (urlInvalid) Text("Nhập URL đầy đủ bắt đầu bằng http:// hoặc https://", color = MaterialTheme.colorScheme.error)
                    Text("Nhập URL frontend có thể truy cập từ điện thoại. Dùng HTTPS khi triển khai thật.", style = MaterialTheme.typography.bodySmall)
                }
            },
            confirmButton = { Button(onClick = { saveUrl() }) { Text("Lưu và kết nối") } },
            dismissButton = { TextButton(onClick = { showSettings = false }) { Text("Huỷ") } },
        )
    }
}

@Composable
private fun ServerSetup(value: String, onValueChange: (String) -> Unit, onSave: () -> Boolean) {
    var invalidUrl by rememberSaveable { mutableStateOf(false) }
    Box(Modifier.fillMaxSize().safeDrawingPadding(), contentAlignment = Alignment.Center) {
        Column(
            modifier = Modifier.widthIn(max = 440.dp).fillMaxWidth().padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Text("Personal Finance", style = MaterialTheme.typography.headlineMedium)
            Text("Kết nối tới frontend đang chạy của dự án. Trên điện thoại thật, dùng IP hoặc tên miền mà thiết bị truy cập được; không dùng localhost.")
            ServerUrlField(value, onValueChange, invalidUrl)
            if (invalidUrl) Text("Nhập URL đầy đủ bắt đầu bằng http:// hoặc https://", color = MaterialTheme.colorScheme.error)
            Button(onClick = { invalidUrl = !onSave() }, modifier = Modifier.fillMaxWidth()) { Text("Kết nối") }
            Text("Ví dụ: https://finance.example.com", style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
private fun ServerUrlField(value: String, onValueChange: (String) -> Unit, isError: Boolean = false) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        modifier = Modifier.fillMaxWidth(),
        label = { Text("URL frontend") },
        placeholder = { Text("https://finance.example.com") },
        singleLine = true,
        isError = isError,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
    )
}

private fun sameOrigin(first: Uri, second: Uri): Boolean =
    first.scheme == second.scheme && first.host == second.host && first.port == second.port

private fun openExternalLink(context: android.content.Context, uri: Uri): Boolean {
    if (uri.scheme == "tel" || uri.scheme == "mailto") {
        return try {
            context.startActivity(Intent(Intent.ACTION_VIEW, uri))
            true
        } catch (_: Exception) {
            true
        }
    }
    if (uri.scheme != "http" && uri.scheme != "https") return true
    return try {
        context.startActivity(Intent(Intent.ACTION_VIEW, uri))
        true
    } catch (_: Exception) {
        true
    }
}
