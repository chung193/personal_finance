package com.example.wallet.ui.screens.about

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ReceiptLong
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.automirrored.rounded.TrendingUp
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Calculate
import androidx.compose.material.icons.rounded.CameraAlt
import androidx.compose.material.icons.rounded.CreditCard
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.ManageAccounts
import androidx.compose.material.icons.rounded.NewReleases
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.PieChart
import androidx.compose.material.icons.rounded.Savings
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material.icons.rounded.Sync
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.theme.WalletThemeTokens

private data class FeatureItem(
    val icon: ImageVector,
    val title: String,
    val description: String,
    val isNew: Boolean = false,
)

private data class FeatureGroup(
    val icon: ImageVector,
    val title: String,
    val description: String,
    val tone: AboutTone,
    val items: List<FeatureItem>,
)

private val featureGroups = listOf(
    FeatureGroup(
        icon = Icons.Rounded.PieChart,
        title = "Tổng quan & phân tích",
        description = "Nắm nhanh dòng tiền và hiệu quả chi tiêu.",
        tone = AboutTone.PRIMARY,
        items = listOf(
            FeatureItem(
                icon = Icons.Rounded.Home,
                title = "Tổng quan tháng",
                description = "Thu chi, ngân sách, biểu đồ, tổng số dư ví hiện tại và giao dịch gần đây trong tháng.",
                isNew = true,
            ),
            FeatureItem(
                icon = Icons.Rounded.PieChart,
                title = "Báo cáo",
                description = "Xem thu chi theo quý, năm, ví và danh mục với biểu đồ trực quan.",
            ),
            FeatureItem(
                icon = Icons.AutoMirrored.Rounded.TrendingUp,
                title = "Theo dõi hóa đơn",
                description = "So sánh tối đa 20 danh mục chi tiêu theo ngày, tuần hoặc tháng trên cùng biểu đồ.",
                isNew = true,
            ),
            FeatureItem(
                icon = Icons.Rounded.AccountBalanceWallet,
                title = "Tài sản ròng",
                description = "Theo dõi vàng, bạc, ngoại tệ theo giá tham chiếu, lịch sử biến động và tổng tài sản ước tính.",
                isNew = true,
            ),
            FeatureItem(
                icon = Icons.Rounded.Notifications,
                title = "Thông báo",
                description = "Trung tâm thông báo, cảnh báo ngân sách và nhắc nhở các khoản quan trọng.",
            ),
        ),
    ),
    FeatureGroup(
        icon = Icons.AutoMirrored.Rounded.ReceiptLong,
        title = "Giao dịch",
        description = "Ghi chép, tìm kiếm và quản lý mọi khoản thu chi.",
        tone = AboutTone.TRANSFER,
        items = listOf(
            FeatureItem(
                icon = Icons.AutoMirrored.Rounded.ReceiptLong,
                title = "Sổ giao dịch",
                description = "Lọc theo ví, danh mục, sự kiện, loại, khoảng tiền và ghi chú; nhóm theo ngày; xem số dư sau giao dịch.",
                isNew = true,
            ),
            FeatureItem(
                icon = Icons.Rounded.AutoAwesome,
                title = "Thêm giao dịch nhanh",
                description = "Nhập câu tự nhiên, biểu thức tính tiền hoặc giọng nói; tự nhận diện số tiền, danh mục và ví.",
                isNew = true,
            ),
            FeatureItem(
                icon = Icons.Rounded.CameraAlt,
                title = "Quét hóa đơn",
                description = "Chụp ảnh hóa đơn để trích xuất khoản chi và các dòng sản phẩm.",
                isNew = true,
            ),
            FeatureItem(
                icon = Icons.Rounded.SwapHoriz,
                title = "Chuyển tiền giữa các ví",
                description = "Ghi nhận chuyển khoản nội bộ và tự điều chỉnh số dư của cả hai ví.",
            ),
            FeatureItem(
                icon = Icons.Rounded.Event,
                title = "Giao dịch theo sự kiện",
                description = "Gắn khoản thu chi với sự kiện để thống kê chi phí và tiến độ.",
            ),
            FeatureItem(
                icon = Icons.Rounded.DeleteOutline,
                title = "Sửa, xóa và xóa hàng loạt",
                description = "Chỉnh sửa giao dịch hoặc chọn nhiều khoản để xóa, số dư ví được hoàn lại tương ứng.",
            ),
        ),
    ),
    FeatureGroup(
        icon = Icons.Rounded.AccountBalanceWallet,
        title = "Ví & tài sản",
        description = "Quản lý tiền mặt, ngân hàng, thẻ và các khoản vay.",
        tone = AboutTone.INCOME,
        items = listOf(
            FeatureItem(
                icon = Icons.Rounded.AccountBalanceWallet,
                title = "Quản lý ví",
                description = "Tiền mặt, ngân hàng, ví điện tử, thẻ tín dụng; theo dõi số dư và lịch sử giao dịch từng ví.",
            ),
            FeatureItem(
                icon = Icons.Rounded.CreditCard,
                title = "Thẻ tín dụng",
                description = "Theo dõi hạn mức, dư nợ, sao kê tháng, ngày đến hạn và nhắc thanh toán.",
            ),
            FeatureItem(
                icon = Icons.Rounded.VolunteerActivism,
                title = "Vay & cho vay",
                description = "Quản lý khoản vay, cho vay, trạng thái và tất toán khi hoàn tất.",
            ),
            FeatureItem(
                icon = Icons.Rounded.Groups,
                title = "Gia đình",
                description = "Ví chung và sổ thu chi gia đình cho các thành viên.",
            ),
        ),
    ),
    FeatureGroup(
        icon = Icons.Rounded.Savings,
        title = "Kế hoạch",
        description = "Lập ngân sách, theo dõi mục tiêu và tính toán thu nhập.",
        tone = AboutTone.WARNING,
        items = listOf(
            FeatureItem(
                icon = Icons.Rounded.Savings,
                title = "Ngân sách",
                description = "Đặt hạn mức theo danh mục/tháng, sao chép tháng trước và cảnh báo khi sắp hoặc đã vượt ngân sách.",
            ),
            FeatureItem(
                icon = Icons.Rounded.Event,
                title = "Sự kiện",
                description = "Gom giao dịch theo sự kiện, xem tổng thu chi và tiến độ hoàn thành.",
            ),
            FeatureItem(
                icon = Icons.Rounded.Notifications,
                title = "Lịch thanh toán & định kỳ",
                description = "Quản lý đăng ký định kỳ và các khoản sắp đến hạn thanh toán.",
            ),
            FeatureItem(
                icon = Icons.Rounded.Groups,
                title = "Chia tiền nhóm",
                description = "Tạo nhóm, thêm thành viên và các khoản chi để chia tiền tiện lợi.",
            ),
            FeatureItem(
                icon = Icons.Rounded.Calculate,
                title = "Tính lương",
                description = "Ước tính thực lĩnh với giờ chuẩn, tăng ca, ngày lễ (hệ số ×4) và các khoản khấu trừ.",
                isNew = true,
            ),
        ),
    ),
    FeatureGroup(
        icon = Icons.Rounded.Palette,
        title = "Tiện ích & cá nhân hóa",
        description = "Tùy biến trải nghiệm và kết nối thêm nhiều công cụ.",
        tone = AboutTone.EXPENSE,
        items = listOf(
            FeatureItem(
                icon = Icons.AutoMirrored.Rounded.Send,
                title = "Telegram bot",
                description = "Liên kết bot để tạo giao dịch bằng tin nhắn với ví và danh mục mặc định.",
                isNew = true,
            ),
            FeatureItem(
                icon = Icons.Rounded.Palette,
                title = "Giao diện cá nhân hóa",
                description = "Sáng/tối/hệ thống, màu sắc, cỡ chữ, logo, favicon và nút tạo nhanh giao dịch.",
                isNew = true,
            ),
            FeatureItem(
                icon = Icons.Rounded.Language,
                title = "Song ngữ Việt/Anh",
                description = "Chuyển đổi ngôn ngữ giao diện ngay trong ứng dụng.",
            ),
            FeatureItem(
                icon = Icons.Rounded.ManageAccounts,
                title = "Quản trị người dùng",
                description = "Quản trị viên quản lý tài khoản và phân quyền người dùng.",
            ),
            FeatureItem(
                icon = Icons.Rounded.Sync,
                title = "Tài khoản & đồng bộ",
                description = "Đăng nhập, quên mật khẩu, dữ liệu đồng bộ giữa Web và Android; xóa dữ liệu tài chính khi cần.",
            ),
        ),
    ),
)

@Composable
fun AllFeaturesScreen(
    onBack: () -> Unit,
    onOpenWhatsNew: () -> Unit,
) {
    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Tất cả tính năng",
            subtitle = "Khám phá mọi công cụ trong ứng dụng",
            onBack = onBack,
        )

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 88.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item {
                AboutHeroCard(
                    icon = Icons.Rounded.Apps,
                    eyebrow = "Danh mục tính năng",
                    title = "Mọi thứ bạn cần để quản lý tài chính",
                    description = "Từ ghi chép chi tiêu hằng ngày đến lập kế hoạch dài hạn, tất cả được gom gọn trong một ứng dụng.",
                    note = "${featureGroups.size} nhóm · ${featureGroups.sumOf { it.items.size }} tính năng · Web & Android",
                ) {
                    Spacer(Modifier.height(14.dp))
                    Button(
                        onClick = onOpenWhatsNew,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Icon(Icons.Rounded.NewReleases, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.size(8.dp))
                        Text("Xem cải tiến phiên bản mới")
                    }
                }
            }

            featureGroups.forEach { group ->
                item {
                    FeatureGroupCard(group)
                }
            }
        }
    }
}

@Composable
private fun FeatureGroupCard(group: FeatureGroup) {
    val accent = group.tone.accent()
    val semantic = WalletThemeTokens.colors
    MinimalCard(
        modifier = Modifier.fillMaxWidth(),
        cornerRadius = 20.dp,
        contentPadding = 16.dp,
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Surface(
                modifier = Modifier.size(44.dp),
                shape = RoundedCornerShape(13.dp),
                color = accent.soft,
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = group.icon,
                        contentDescription = null,
                        tint = accent.tint,
                        modifier = Modifier.size(22.dp),
                    )
                }
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(group.title, style = MaterialTheme.typography.titleMedium)
                Text(
                    text = group.description,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            AboutFeaturePill("${group.items.size}", accent)
        }

        Spacer(Modifier.height(14.dp))

        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            group.items.forEachIndexed { index, item ->
                if (index > 0) {
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(1.dp),
                        color = semantic.border,
                    ) {}
                }
                FeatureItemRow(item, accent)
            }
        }
    }
}

@Composable
private fun FeatureItemRow(
    item: FeatureItem,
    accent: AboutAccent,
) {
    Row(
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Surface(
            modifier = Modifier.size(32.dp),
            shape = RoundedCornerShape(10.dp),
            color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.65f),
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = item.icon,
                    contentDescription = null,
                    tint = accent.tint,
                    modifier = Modifier.size(17.dp),
                )
            }
        }
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = item.title,
                    style = MaterialTheme.typography.titleSmall,
                    modifier = Modifier.weight(1f, fill = false),
                )
                if (item.isNew) {
                    Surface(
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.primary,
                    ) {
                        Text(
                            text = "Mới",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onPrimary,
                            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                        )
                    }
                }
            }
            Text(
                text = item.description,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}
