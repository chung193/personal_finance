package com.example.wallet.ui.screens.planning

import android.content.Intent
import android.provider.Settings
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.wallet.core.formatDisplayDate
import com.example.wallet.core.formatMoney
import com.example.wallet.data.model.UserSession
import com.example.wallet.data.model.Wallet
import com.example.wallet.data.remote.ApiClient
import com.example.wallet.paymentSync
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.MonthSwitcherBar
import com.example.wallet.ui.screens.more.SecondaryRoute
import com.example.wallet.ui.screens.transactions.IsoDatePickerDialog
import kotlinx.coroutines.*
import org.json.*
import java.time.*
import java.time.temporal.ChronoUnit

private fun JSONArray.rows() = List(length()) { getJSONObject(it) }

private class Requests(val session: UserSession, val scope: CoroutineScope) {
    var busy by mutableStateOf(false)
    var error by mutableStateOf("")
    var revision by mutableIntStateOf(0)

    suspend fun get(path: String) = ApiClient.request("GET", path, session.token)

    fun send(path: String, body: JSONObject? = null, method: String = "POST", done: (JSONObject) -> Unit = {}) {
        if (busy) return
        busy = true
        error = ""
        scope.launch {
            try {
                done(ApiClient.request(method, path, session.token, body))
                revision++
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                error = e.message ?: "Không lưu được dữ liệu."
            } finally {
                busy = false
            }
        }
    }
}

@Composable
private fun Requests.load(path: String): JSONObject? {
    var data by remember(path) { mutableStateOf<JSONObject?>(null) }
    LaunchedEffect(path, revision) {
        try {
            data = get(path)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            error = e.message ?: "Không tải được dữ liệu."
        }
    }
    return data
}

@Composable
fun PlanningScreen(route: SecondaryRoute, state: WalletUiState, back: () -> Unit, refresh: () -> Unit) {
    val session = state.session ?: return
    val scope = rememberCoroutineScope()
    val api = remember(session, route) { Requests(session, scope) }
    var previousTransactions by remember { mutableStateOf(state.allTransactions) }
    LaunchedEffect(state.allTransactions) {
        if (state.allTransactions != previousTransactions) {
            previousTransactions = state.allTransactions
            api.revision++
        }
    }
    val title = when (route) {
        SecondaryRoute.PAYMENTS -> "Lịch thanh toán"
        SecondaryRoute.FAMILY -> "Gia đình"
        else -> "Báo cáo"
    }
    Column(Modifier.fillMaxSize().imePadding().padding(horizontal = 16.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            TextButton(onClick = back) { Text("‹ Trở về") }
            Text(title, style = MaterialTheme.typography.titleMedium)
            TextButton(onClick = {
                api.error = ""
                api.revision++
                refresh()
            }) { Text("Làm mới") }
        }
        if (api.busy) LinearProgressIndicator(Modifier.fillMaxWidth())
        if (api.error.isNotBlank()) Text(api.error, color = MaterialTheme.colorScheme.error)
        Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(bottom = 36.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)) {
            when (route) {
                SecondaryRoute.FAMILY -> Family(api, state.wallets, refresh)
                SecondaryRoute.PAYMENTS -> Payments(api, state.wallets, refresh)
                else -> ReportPicker(api, state)
            }
        }
    }
}

@Composable
internal fun Panel(content: @Composable ColumnScope.() -> Unit) {
    OutlinedCard(Modifier.fillMaxWidth()) {
        Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp), content = content)
    }
}

@Composable
private fun Field(label: String, value: String, numeric: Boolean = false, change: (String) -> Unit) {
    OutlinedTextField(value, { if (!numeric || it.all(Char::isDigit)) change(it) }, Modifier.fillMaxWidth(),
        label = { Text(label) }, singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = if (numeric) KeyboardType.Number else KeyboardType.Text))
}

@Composable
private fun DateField(label: String, date: String, change: (String) -> Unit) {
    var show by remember { mutableStateOf(false) }
    OutlinedButton(onClick = { show = true }) { Text("$label · " + formatDisplayDate(date)) }
    if (show) IsoDatePickerDialog(date, { change(it); show = false }, { show = false })
}

@Composable
private fun Confirm(label: String, question: String, action: () -> Unit) {
    var show by remember { mutableStateOf(false) }
    TextButton(onClick = { show = true }) { Text(label) }
    if (show) AlertDialog(onDismissRequest = { show = false }, text = { Text(question) },
        confirmButton = { TextButton(onClick = { show = false; action() }) { Text(label) } },
        dismissButton = { TextButton(onClick = { show = false }) { Text("Hủy") } })
}

@Composable
private fun Payments(api: Requests, wallets: List<Wallet>, refresh: () -> Unit) {
    val context = LocalContext.current
    val rows = api.load("subscriptions")?.getJSONArray("data")?.rows() ?: return
    val today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"))
    var edit by remember { mutableStateOf<JSONObject?>(null) }
    fun changed() {
        edit = null
        context.paymentSync()
        refresh()
    }
    Text("Nhắc mỗi ngày từ mốc đã chọn đến khi xác nhận. Xác nhận chuyển kỳ, không tự ghi giao dịch.")
    OutlinedButton(onClick = {
        context.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName))
    }) { Text("Quyền thông báo trên điện thoại") }
    val draft = edit
    if (draft != null) {
        val id = draft.optLong("id")
        val card = draft.optLong("wallet_id") > 0
        var name by remember(draft) { mutableStateOf(draft.optString("name")) }
        var amount by remember(draft) { mutableStateOf(draft.optString("amount")) }
        var lead by remember(draft) { mutableStateOf(draft.optString("lead", "3")) }
        var due by remember(draft) { mutableStateOf(draft.optString("due", today.toString())) }
        var months by remember(draft) { mutableIntStateOf(draft.optInt("months", 1)) }
        Panel {
            if (card) Text("Trả thẻ · $name", style = MaterialTheme.typography.titleMedium)
            else Field("Dịch vụ, ví dụ Spotify", name) { name = it }
            Field(if (card) "Dự kiến (đ, có thể bỏ trống)" else "Số tiền (đ)", amount, true) { amount = it }
            DateField("Hạn tiếp theo", due) { due = it }
            if (!card) Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf(1, 3, 6, 12).forEach { n ->
                    FilterChip(months == n, { months = n }, { Text("$n tháng") })
                }
            }
            Field("Nhắc trước 0–365 ngày", lead, true) { lead = it }
            Row {
                Button(enabled = !api.busy && name.isNotBlank() && (lead.toIntOrNull() ?: -1) in 0..365 &&
                    ((card && amount.isBlank()) || (amount.toLongOrNull() ?: -1L) >= (if (card) 0L else 1L)), onClick = {
                    val body = JSONObject().put("name", name).put("amount", amount.toLongOrNull() ?: 0L)
                        .put("months", months).put("lead", lead.toInt()).put("due", due)
                    if (card) body.put("wallet_id", draft.getLong("wallet_id"))
                    api.send(if (id == 0L) "subscriptions" else "subscriptions/$id", body,
                        if (id == 0L) "POST" else "PUT") { changed() }
                }) { Text("Lưu lịch") }
                TextButton(onClick = { edit = null }) { Text("Hủy") }
            }
        }
        return
    }
    Button(onClick = { edit = JSONObject() }) { Text("+ Thêm đăng ký định kỳ") }
    val cards = wallets.filter { it.walletType == "credit_card" }
    if (cards.isEmpty()) Text("Thêm ví loại thẻ tín dụng để đặt lịch trả thẻ.")
    cards.filter { card -> rows.none { it.optLong("wallet_id") == card.id } }.forEach { card ->
        OutlinedButton(onClick = { edit = JSONObject().put("name", card.name).put("wallet_id", card.id) }) {
            Text("+ Nhắc trả thẻ " + card.name)
        }
    }
    rows.forEach { row -> key(row.getLong("id")) {
        val path = "subscriptions/" + row.getLong("id")
        val due = row.getString("due")
        val days = ChronoUnit.DAYS.between(today, LocalDate.parse(due))
        val name = (if (row.optLong("wallet_id") > 0) "Trả thẻ · " else "") + row.getString("name")
        Panel {
            Text(name, style = MaterialTheme.typography.titleMedium)
            if (row.getLong("amount") > 0) Text(formatMoney(row.getLong("amount")))
            Text("Hạn " + formatDisplayDate(due) + " · Mỗi " + row.getInt("months") + " tháng")
            Text("Nhắc trước " + row.getInt("lead") + " ngày")
            if (days <= row.getInt("lead")) Text(when {
                days < 0 -> "Quá hạn " + -days + " ngày"
                days == 0L -> "Đến hạn hôm nay"
                else -> "Còn $days ngày"
            }, color = MaterialTheme.colorScheme.error)
            Row {
                Confirm("Đã đóng", "Xác nhận thanh toán $name kỳ $due?") {
                    api.send("$path/paid", JSONObject().put("due", due)) { changed() }
                }
                TextButton(onClick = { edit = row }) { Text("Sửa") }
                Confirm("Xóa", "Xóa lịch $name?") { api.send(path, method = "DELETE") { changed() } }
            }
        }
    } }
}

@Composable
private fun Family(api: Requests, personal: List<Wallet>, refresh: () -> Unit) {
    val groups = api.load("families")?.getJSONArray("data")?.rows() ?: return
    var selected by remember { mutableLongStateOf(0L) }
    var value by remember { mutableStateOf("") }
    var join by remember { mutableStateOf(false) }
    var expanded by remember { mutableStateOf(groups.isEmpty()) }
    Text("Từ ngày cùng tham gia, các thành viên thấy thu chi, ghi chú và tên ví của nhau. Số dư ví cá nhân vẫn riêng tư.")
    OutlinedButton(onClick = { expanded = !expanded }) { Text(if (expanded) "Thu gọn" else "Tạo hoặc tham gia nhóm") }
    if (expanded) Panel {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(!join, { join = false; value = "" }, { Text("Tạo nhóm") })
            FilterChip(join, { join = true; value = "" }, { Text("Tham gia") })
        }
        Field(if (join) "Mã mời dùng một lần" else "Tên nhóm", value) { value = it }
        Button(enabled = !api.busy && value.isNotBlank(), onClick = {
            val body = JSONObject().put(if (join) "invite" else "name", value.trim())
            api.send(if (join) "families/join" else "families", body) { result ->
                val ids = groups.map { it.getLong("id") }
                result.getJSONArray("data").rows().firstOrNull { it.getLong("id") !in ids }?.let {
                    selected = it.getLong("id")
                }
                expanded = false
                value = ""
            }
        }) { Text(if (join) "Tham gia" else "Tạo nhóm") }
    }
    val group = groups.find { it.getLong("id") == selected } ?: groups.firstOrNull() ?: return
    val id = group.getLong("id")
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        groups.forEach { g ->
            FilterChip(g.getLong("id") == id, { selected = g.getLong("id") }, { Text(g.getString("name")) })
        }
    }
    key(id) { Ledger(api, group, id, personal, refresh) }
}

@Composable
private fun Ledger(api: Requests, group: JSONObject, id: Long, personal: List<Wallet>, refresh: () -> Unit) {
    val path = "families/$id"
    var month by remember { mutableStateOf(YearMonth.now()) }
    var invite by remember { mutableStateOf(false) }
    val familyName = group.getString("name")
    var dissolved by remember { mutableStateOf(false) }
    if (dissolved) {
        Text("Đã giải tán nhóm.")
        return
    }
    if (group.optBoolean("owner")) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Confirm("Giải tán nhóm", "Giải tán $familyName? Mã mời và quyền truy cập chung sẽ hết hiệu lực. Ví về chủ sở hữu với số dư hiện tại. Mỗi người giữ lịch sử giao dịch của mình. Không thể hoàn tác.") {
                api.send(path, method = "DELETE") {
                    dissolved = true
                    refresh()
                }
            }
        TextButton(onClick = { invite = !invite }) { Text(if (invite) "Ẩn mã" else "Mời thành viên") }
        }
        if (invite) {
            Text("Nhấn giữ để sao chép mã một lần. Làm mới sau khi thành viên tham gia.")
            androidx.compose.foundation.text.selection.SelectionContainer { Text(group.getString("invite")) }
        }
    }
    var reports by remember { mutableStateOf(false) }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        FilterChip(!reports, { reports = false }, { Text("Ví và giao dịch") })
        FilterChip(reports, { reports = true }, { Text("Báo cáo") })
    }
    if (reports) {
        FamilyReport(api, id)
        return
    }
    MonthSwitcherBar(month, { month = it }, allowFutureMonths = true)
    val data = api.load("$path?month=$month")?.getJSONObject("data") ?: return
    val members = data.getJSONArray("members").rows().associate { it.getLong("id") to it.getString("name") }
    val rows = data.optJSONArray("transactions")?.rows().orEmpty()
    val wallets = data.optJSONArray("wallets")?.rows().orEmpty()
    Panel {
        Text("Ví chung · Số dư hiện tại", style = MaterialTheme.typography.titleMedium)
        wallets.forEach { wallet -> key(wallet.getLong("id")) {
            val name = wallet.getString("name")
            val owner = wallet.optLong("user_id")
            Text(name + " · " + formatMoney(wallet.getDouble("amount")))
            Text("Chủ ví · " + members[owner].orEmpty(), style = MaterialTheme.typography.bodySmall)
            if (owner == api.session.id) {
                Confirm("Ngừng chia sẻ", "Đưa $name về ví cá nhân với số dư hiện tại? Thành viên khác sẽ không thể dùng ví này. Các giao dịch cũ vẫn có trong báo cáo nhóm.") {
                    api.send("$path/wallets/" + wallet.getLong("id"), method = "DELETE") { refresh() }
                }
            }
        } }
        if (wallets.isEmpty()) Text("Chưa có ví chung.")
        Text("Dùng nút thêm giao dịch như bình thường và chọn ví muốn sử dụng.")
        var choosing by remember { mutableStateOf(false) }
        OutlinedButton(onClick = { choosing = !choosing }) { Text(if (choosing) "Đóng danh sách" else "Dùng ví có sẵn") }
        if (choosing) {
            if (personal.isEmpty()) Text("Bạn chưa có ví cá nhân để chia sẻ.")
            personal.forEach { wallet -> key(wallet.id) {
                Confirm(wallet.name, "Chia sẻ " + wallet.name + " với " + familyName +
                    "? Cả nhóm sẽ thấy số dư và được ghi thu chi. Ví chuyển khỏi danh sách cá nhân đến khi ngừng chia sẻ.") {
                    api.send("$path/wallets/" + wallet.id, method = "PUT") {
                        choosing = false
                        refresh()
                    }
                }
            } }
        }
        if (group.optBoolean("owner")) {
            var adding by remember { mutableStateOf(false) }
            TextButton(onClick = { adding = !adding }) { Text(if (adding) "Hủy" else "+ Tạo ví chung") }
            if (adding) {
                var name by remember { mutableStateOf("") }
                var amount by remember { mutableStateOf("0") }
                Field("Tên ví chung", name) { name = it }
                Field("Số dư ban đầu (đ)", amount, true) { amount = it }
                Button(enabled = !api.busy && name.isNotBlank() && amount.toLongOrNull() != null, onClick = {
                    api.send("$path/wallets", JSONObject().put("name", name.trim()).put("amount", amount.toLong())) {
                        adding = false
                    }
                }) { Text("Tạo ví") }
            }
        }
    }
    fun total(list: List<JSONObject>, type: String) = list.filter {
        it.getJSONObject("category").getString("type") == type
    }.sumOf { it.getDouble("amount") }
    val income = total(rows, "income")
    val expense = total(rows, "expense")
    Panel {
        Text("Thu " + formatMoney(income) + " · Chi " + formatMoney(expense))
        Text("Còn lại " + formatMoney(income - expense), style = MaterialTheme.typography.titleMedium)
        members.forEach { (user, name) ->
            val own = rows.filter { it.getLong("user_id") == user }
            Text(name + " · Thu " + formatMoney(total(own,"income")) + " · Chi " + formatMoney(total(own,"expense")))
        }
    }
    if (rows.isEmpty()) Text("Tháng này chưa có giao dịch.")
    rows.forEach { row ->
        val category = row.getJSONObject("category")
        val wallet = row.getJSONObject("wallet")
        Panel {
            Text(members[row.getLong("user_id")].orEmpty() + " · " + formatDisplayDate(row.getString("date")))
            Text(category.getString("name") + " · " + (if (category.getString("type") == "expense") "−" else "+") +
                formatMoney(row.getDouble("amount")), style = MaterialTheme.typography.titleMedium)
            Text((if (wallet.optBoolean("shared")) "Ví chung · " else "") + wallet.getString("name"))
            if (row.optString("note").isNotBlank()) Text(row.getString("note"))
        }
    }
    val archive = data.getJSONArray("entries").rows()
    if (archive.isNotEmpty()) Panel {
        Text("Sổ cũ · Không tính vào báo cáo")
        archive.forEach { Text(formatDisplayDate(it.getString("date")) + " · " + it.getString("note") +
            (if (it.getString("type") == "expense") " −" else " +") + formatMoney(it.getLong("amount"))) }
    }
}

@Composable
private fun ReportPicker(api: Requests, state: WalletUiState) {
    val families = api.load("families")?.getJSONArray("data")?.rows().orEmpty()
    var id by remember { mutableLongStateOf(0) }
    if (families.isNotEmpty()) Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        FilterChip(id == 0L, { id = 0 }, { Text("Cá nhân") })
        families.forEach { family ->
            FilterChip(id == family.getLong("id"), { id = family.getLong("id") }, { Text(family.getString("name")) })
        }
    }
    if (id == 0L) Reports(state.allTransactions) else FamilyReport(api, id)
}

@Composable
private fun FamilyReport(api: Requests, id: Long) {
    Reports(emptyList()) { year ->
        val data = api.load("families/$id?year=$year")
        remember(data) {
            data?.getJSONObject("data")?.let { result ->
                val members = result.getJSONArray("members").rows().associate { it.getLong("id") to it.getString("name") }
                result.optJSONArray("transactions")?.rows().orEmpty().map { row ->
                    val author = row.getLong("user_id")
                    ApiClient.parseTransaction(row).copy(familyMemberId = author, familyMemberName = members[author])
                }
            }
        }
    }
}
