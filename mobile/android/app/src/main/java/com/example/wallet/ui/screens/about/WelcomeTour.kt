package com.example.wallet.ui.screens.about

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.mutableStateOf
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import com.example.wallet.R
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.screens.more.SecondaryRoute
import com.example.wallet.ui.screens.more.moreTiles

private val tabs = listOf(
    "Tổng quan" to "Xem số dư các ví, tổng thu chi và giao dịch gần đây. Nếu mới bắt đầu, hãy vào Ví & Thẻ để tạo ví đầu tiên.",
    "Giao dịch" to "Tra cứu các khoản đã ghi, lọc theo ví hoặc danh mục và mở một giao dịch để sửa thông tin.",
    "Thêm (+)" to "Ghi thu chi bằng cách nhập “50k cafe”, đọc bằng micro hoặc quét hóa đơn. Kiểm tra số tiền, ví và danh mục trước khi lưu.",
    "Ví & Thẻ" to "Tạo ví tiền mặt, tài khoản ngân hàng hoặc thẻ tín dụng. Nhập số dư ban đầu và đặt hạn mức cho thẻ.",
    "Mở rộng" to "Tìm báo cáo, công cụ lập kế hoạch và cài đặt ở đây. Các bước tiếp theo giải thích từng mục theo thứ tự trong menu.",
)

private fun SecondaryRoute.guide() = when (this) {
    SecondaryRoute.WHATS_NEW -> "Xem những chức năng vừa bổ sung và các thay đổi trong phiên bản mới."
    SecondaryRoute.ALL_FEATURES -> "Tra cứu danh sách công cụ theo nhóm để tìm chức năng phù hợp với nhu cầu của bạn."
    SecondaryRoute.TOUR -> "Mở lại hướng dẫn này bất cứ lúc nào. Bấm Chọn menu để chuyển thẳng tới mục cần xem."
    SecondaryRoute.DONATE -> "Quét mã MoMo nếu bạn muốn ủng hộ ứng dụng. Hãy kiểm tra tên người nhận trước khi chuyển."
    SecondaryRoute.NET_WORTH -> "Nhập lượng vàng, bạc và ngoại tệ đang có để ước tính tổng tài sản cùng số dư ví theo giá tham khảo."
    SecondaryRoute.NOTIFICATIONS -> "Xem nhắc nhở thanh toán và cảnh báo ngân sách để biết khoản nào cần xử lý."
    SecondaryRoute.PAYMENTS -> "Theo dõi hạn trả thẻ và các khoản định kỳ như tiền Internet. Đánh dấu khi đã thanh toán."
    SecondaryRoute.REPORTS -> "Chọn kỳ để so sánh thu chi và xem ví hoặc danh mục nào chi nhiều nhất."
    SecondaryRoute.FAMILY -> "Tạo hoặc tham gia nhóm gia đình để cùng ghi và theo dõi các khoản thu chi trong ví chung."
    SecondaryRoute.BUDGETS -> "Đặt giới hạn chi cho từng danh mục theo tháng, ví dụ 3 triệu cho ăn uống, rồi xem còn được chi bao nhiêu."
    SecondaryRoute.CATEGORIES -> "Tạo nhóm thu hoặc chi như Lương, Ăn uống để phân loại giao dịch và tổng hợp báo cáo."
    SecondaryRoute.EVENTS -> "Tạo sự kiện như một chuyến đi, gắn giao dịch vào đó và xem tổng chi phí khi kết thúc."
    SecondaryRoute.LOANS -> "Ghi khoản đi vay hoặc cho vay, theo dõi số tiền còn nợ và cập nhật khi đã trả."
    SecondaryRoute.SPLIT_EXPENSES -> "Thêm thành viên và từng khoản chi, chọn người đã trả để tính ai cần chuyển bao nhiêu cho ai."
    SecondaryRoute.BILL_TRACKING -> "Chọn danh mục điện, nước và khoảng thời gian để so sánh chi phí giữa các kỳ."
    SecondaryRoute.SALARY -> "Nhập mức lương và thông tin khấu trừ để ước tính tiền thực nhận sau thuế, bảo hiểm."
    SecondaryRoute.ADMIN_USERS -> "Tìm và quản lý tài khoản người dùng. Chỉ quản trị viên mới thấy mục này."
    SecondaryRoute.SETTINGS -> "Đổi giao diện, cấu hình nhập liệu và liên kết Telegram để ghi giao dịch qua tin nhắn."
}

@Composable
fun WelcomeTour(state: WalletUiState, onClose: () -> Unit) {
    val steps = tabs + moreTiles(state).map { it.title to it.route.guide() }
    var step by rememberSaveable { mutableIntStateOf(0) }
    var choosing by rememberSaveable { mutableStateOf(false) }
    AlertDialog(
        onDismissRequest = onClose,
        title = { Text("${step + 1}/${steps.size} · ${steps[step].first}") },
        text = {
            Column {
                Text(if (step < tabs.size) "Thanh điều hướng" else "Mở rộng → ${steps[step].first}")
                Text(steps[step].second, modifier = Modifier.padding(top = 8.dp))
                Box {
                    TextButton(onClick = { choosing = true }) { Text("Chọn menu ▾") }
                    DropdownMenu(expanded = choosing, onDismissRequest = { choosing = false }) {
                        steps.forEachIndexed { index, item ->
                            DropdownMenuItem(
                                text = { Text("${index + 1}. ${item.first}") },
                                onClick = { step = index; choosing = false },
                            )
                        }
                    }
                }
            }
        },
        dismissButton = {
            Row {
                TextButton(onClick = onClose) { Text("Bỏ qua") }
                if (step > 0) TextButton(onClick = { step-- }) { Text("Quay lại") }
            }
        },
        confirmButton = {
            Button(onClick = { if (step == steps.lastIndex) onClose() else step++ }) {
                Text(if (step == steps.lastIndex) "Hoàn tất" else "Tiếp")
            }
        },
    )
}

@Composable
fun DonateScreen(onBack: () -> Unit) {
    Column(Modifier.fillMaxSize()) {
        MinimalTopBar(title = "Donate", subtitle = "Ủng hộ Personal Finance", onBack = onBack)
        Column(Modifier.verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Text("Cảm ơn bạn đã đồng hành cùng ứng dụng. Mọi đóng góp đều tự nguyện.")
            Image(painterResource(R.drawable.momo), contentDescription = "MoMo VietQR · VU DINH CHUNG", modifier = Modifier.fillMaxWidth())
            Text("Quét mã bằng MoMo hoặc ứng dụng ngân hàng. Nếu đang dùng cùng điện thoại, chụp màn hình rồi chọn ảnh trong trình quét. Kiểm tra tên VU DINH CHUNG trước khi chuyển.")
        }
    }
}
