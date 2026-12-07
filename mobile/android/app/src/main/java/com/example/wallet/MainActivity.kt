package com.example.wallet

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.example.wallet.ui.theme.WalletTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.text.NumberFormat
import java.time.LocalDate
import java.util.Locale

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val preferences = getSharedPreferences("wallet_session", MODE_PRIVATE)
        setContent { WalletTheme { WalletApp(preferences) } }
    }
}

private data class WalletItem(val name: String, val amount: Double, val includeInTotal: Boolean)
private data class TransactionItem(val note: String, val category: String, val amount: Double, val date: String, val type: String)
private data class DashboardData(
    val userName: String,
    val wallets: List<WalletItem>,
    val transactions: List<TransactionItem>,
    val income: Double,
    val expense: Double,
) {
    val balance: Double get() = wallets.filter { it.includeInTotal }.sumOf { it.amount }
}

@Composable
private fun WalletApp(preferences: android.content.SharedPreferences) {
    val scope = rememberCoroutineScope()
    var token by remember { mutableStateOf(preferences.getString("token", null)) }
    var name by remember { mutableStateOf(preferences.getString("name", "") ?: "") }
    var dashboard by remember { mutableStateOf<DashboardData?>(null) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    fun refresh() {
        val accessToken = token ?: return
        scope.launch {
            loading = true
            error = null
            try {
                dashboard = withContext(Dispatchers.IO) { WalletApi.dashboard(accessToken, name) }
            } catch (exception: Exception) {
                error = exception.message ?: "Không thể tải dữ liệu. Vui lòng thử lại."
                if (exception is ApiException && exception.code == 401) {
                    preferences.edit().clear().apply()
                    token = null
                    dashboard = null
                }
            } finally {
                loading = false
            }
        }
    }

    LaunchedEffect(token) { if (token != null && dashboard == null) refresh() }

    if (token == null) {
        LoginScreen(
            loading = loading,
            error = error,
            onLogin = { email, password ->
                scope.launch {
                    loading = true
                    error = null
                    try {
                        val session = withContext(Dispatchers.IO) { WalletApi.login(email, password) }
                        token = session.first
                        name = session.second
                        preferences.edit().putString("token", session.first).putString("name", session.second).apply()
                    } catch (exception: Exception) {
                        error = exception.message ?: "Đăng nhập thất bại."
                    } finally {
                        loading = false
                    }
                }
            },
        )
    } else {
        DashboardScreen(
            userName = name,
            dashboard = dashboard,
            loading = loading,
            error = error,
            onRefresh = ::refresh,
            onLogout = {
                preferences.edit().clear().apply()
                token = null
                dashboard = null
                error = null
            },
        )
    }
}

@Composable
private fun LoginScreen(loading: Boolean, error: String?, onLogin: (String, String) -> Unit) {
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    Column(
        modifier = Modifier.fillMaxSize().padding(horizontal = 24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("Ví của tôi", style = MaterialTheme.typography.headlineLarge)
        Text("Đăng nhập để quản lý tài chính", style = MaterialTheme.typography.bodyLarge)
        Spacer(Modifier.height(28.dp))
        OutlinedTextField(email, { email = it }, label = { Text("Email") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        Spacer(Modifier.height(12.dp))
        OutlinedTextField(
            password, { password = it }, label = { Text("Mật khẩu") }, singleLine = true,
            visualTransformation = PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth(),
        )
        error?.let { Spacer(Modifier.height(12.dp)); Text(it, color = MaterialTheme.colorScheme.error) }
        Spacer(Modifier.height(20.dp))
        Button(
            onClick = { onLogin(email.trim(), password) },
            enabled = !loading && email.isNotBlank() && password.isNotBlank(),
            modifier = Modifier.fillMaxWidth(),
        ) {
            if (loading) CircularProgressIndicator(modifier = Modifier.height(20.dp), strokeWidth = 2.dp)
            else Text("Đăng nhập")
        }
    }
}

@Composable
private fun DashboardScreen(
    userName: String,
    dashboard: DashboardData?,
    loading: Boolean,
    error: String?,
    onRefresh: () -> Unit,
    onLogout: () -> Unit,
) {
    Scaffold { insets ->
        Column(
            modifier = Modifier.fillMaxSize().padding(insets).verticalScroll(rememberScrollState()).padding(20.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.weight(1f)) {
                    Text("Xin chào${if (userName.isNotBlank()) ", $userName" else ""}", style = MaterialTheme.typography.titleLarge)
                    Text("Tổng quan tài chính", style = MaterialTheme.typography.bodyMedium)
                }
                TextButton(onClick = onRefresh) { Text("Làm mới") }
                TextButton(onClick = onLogout) { Text("Đăng xuất") }
            }
            Spacer(Modifier.height(16.dp))
            error?.let {
                Text(it, color = MaterialTheme.colorScheme.error)
                Spacer(Modifier.height(12.dp))
            }
            if (loading && dashboard == null) {
                CircularProgressIndicator(Modifier.align(Alignment.CenterHorizontally).padding(32.dp))
            }
            dashboard?.let { data ->
                SummaryCard("Tổng số dư", data.balance)
                Spacer(Modifier.height(12.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    SummaryCard("Thu tháng này", data.income, Modifier.weight(1f), positive = true)
                    SummaryCard("Chi tháng này", data.expense, Modifier.weight(1f), positive = false)
                }
                Spacer(Modifier.height(24.dp))
                Text("Ví", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(8.dp))
                if (data.wallets.isEmpty()) Text("Chưa có ví nào.", style = MaterialTheme.typography.bodyMedium)
                data.wallets.forEach { wallet ->
                    Card(Modifier.fillMaxWidth().padding(bottom = 8.dp)) {
                        Row(Modifier.fillMaxWidth().padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(wallet.name)
                            Text(money(wallet.amount))
                        }
                    }
                }
                Spacer(Modifier.height(16.dp))
                Text("Giao dịch gần đây", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(8.dp))
                if (data.transactions.isEmpty()) Text("Chưa có giao dịch.", style = MaterialTheme.typography.bodyMedium)
                data.transactions.take(20).forEach { transaction ->
                    Card(Modifier.fillMaxWidth().padding(bottom = 8.dp)) {
                        Row(Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                            Column(Modifier.weight(1f).padding(end = 12.dp)) {
                                Text(transaction.category.ifBlank { transaction.note.ifBlank { "Giao dịch" } }, style = MaterialTheme.typography.bodyLarge)
                                Text(transaction.date, style = MaterialTheme.typography.bodySmall)
                            }
                            Text(
                                (if (transaction.type == "income") "+" else "−") + money(transaction.amount),
                                color = if (transaction.type == "income") MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error,
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SummaryCard(label: String, amount: Double, modifier: Modifier = Modifier, positive: Boolean? = null) {
    Card(modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp)) {
            Text(label, style = MaterialTheme.typography.bodyMedium)
            Spacer(Modifier.height(6.dp))
            Text(money(amount), style = MaterialTheme.typography.titleLarge,
                color = when (positive) {
                    true -> MaterialTheme.colorScheme.primary
                    false -> MaterialTheme.colorScheme.error
                    null -> MaterialTheme.colorScheme.onSurface
                })
        }
    }
}

private fun money(amount: Double): String = NumberFormat.getNumberInstance(Locale("vi", "VN")).format(amount) + " ₫"

private data class ApiException(val code: Int, override val message: String) : Exception(message)

private object WalletApi {
    private val baseUrl = BuildConfig.API_BASE_URL.trimEnd('/') + "/"

    fun login(email: String, password: String): Pair<String, String> {
        val response = request("login", body = JSONObject().put("email", email).put("password", password))
        val data = response.getJSONObject("data")
        val user = data.optJSONObject("user") ?: JSONObject()
        return data.getString("token") to user.optString("name", "")
    }

    fun dashboard(token: String, fallbackName: String): DashboardData {
        val today = LocalDate.now()
        val from = today.withDayOfMonth(1).toString()
        val to = today.toString()
        val walletResponse = request("wallet/all", token)
        val walletEnvelope = walletResponse.optJSONObject("data")
        val walletData = walletResponse.opt("data")
        val walletsJson = when (walletData) {
            is org.json.JSONArray -> walletData
            is JSONObject -> walletData.optJSONArray("data") ?: walletData.optJSONArray("items")
            else -> walletEnvelope?.optJSONArray("data") ?: walletEnvelope?.optJSONArray("items")
        }
        val walletList = buildList {
            if (walletsJson != null) for (i in 0 until walletsJson.length()) {
                val item = walletsJson.getJSONObject(i)
                add(WalletItem(
                    item.optString("name", "Ví"),
                    item.optDouble("amount", 0.0),
                    item.optBoolean("include_in_total", true),
                ))
            }
        }
        val incomeResponse = request("transaction/report?from_date=$from&to_date=$to&type=income", token).getJSONObject("data")
        val expenseResponse = request("transaction/report?from_date=$from&to_date=$to&type=expense", token).getJSONObject("data")
        val income = incomeResponse.optDouble("total_amount", 0.0)
        val expense = expenseResponse.optDouble("total_amount", 0.0)
        val transactionsJson = request("transaction/report?from_date=$from&to_date=$to", token)
            .getJSONObject("data")
            .optJSONArray("transactions")
        val transactions = buildList {
            if (transactionsJson != null) for (i in 0 until transactionsJson.length()) {
                val item = transactionsJson.getJSONObject(i)
                val category = item.optJSONObject("category")?.optString("name", "").orEmpty()
                add(TransactionItem(item.optString("note", ""), category, item.optDouble("amount", 0.0), item.optString("date", ""), item.optString("type", "expense")))
            }
        }
        return DashboardData(fallbackName, walletList, transactions, income, expense)
    }

    private fun request(path: String, token: String? = null, body: JSONObject? = null): JSONObject {
        val connection = (java.net.URL(baseUrl + path).openConnection() as java.net.HttpURLConnection).apply {
            requestMethod = if (body == null) "GET" else "POST"
            connectTimeout = 15000
            readTimeout = 15000
            setRequestProperty("Accept", "application/json")
            token?.let { setRequestProperty("Authorization", "Bearer $it") }
            if (body != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
            }
        }
        try {
            if (body != null) connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
            val payload = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
            val json = runCatching { JSONObject(payload) }.getOrElse { JSONObject() }
            if (status !in 200..299) throw ApiException(status, json.optString("message", "Lỗi kết nối máy chủ ($status)."))
            return json
        } finally {
            connection.disconnect()
        }
    }
}
