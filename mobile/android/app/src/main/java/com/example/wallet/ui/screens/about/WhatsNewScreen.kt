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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ReceiptLong
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.automirrored.rounded.TrendingUp
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Calculate
import androidx.compose.material.icons.rounded.NewReleases
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.Savings
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.example.wallet.BuildConfig
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.theme.WalletThemeTokens

private data class WhatsNewItem(
    val icon: ImageVector,
    val title: String,
    val description: String,
    val tag: String,
    val tone: AboutTone,
)

private val whatsNewItems = listOf(
    WhatsNewItem(
        icon = Icons.Rounded.Palette,
        title = "Giao diện theo phong cách của bạn",
        description = "Tùy chỉnh màu nhấn, màu nền, màu khoản thu/chi và biểu đồ cho cả chế độ sáng/tối. Đổi cỡ chữ, logo, favicon và bật nút tạo giao dịch nhanh trên mọi màn hình.",
        tag = "Mới",
        tone = AboutTone.PRIMARY,
    ),
    WhatsNewItem(
        icon = Icons.Rounded.AccountBalanceWallet,
        title = "Tổng số dư ví hiện tại",
        description = "Thẻ tổng quan hiển thị tổng số dư tất cả ví theo số liệu mới nhất từ máy chủ, giúp bạn nắm tiền đang có ngay khi mở ứng dụng.",
        tag = "Mới",
        tone = AboutTone.INCOME,
    ),
    WhatsNewItem(
        icon = Icons.AutoMirrored.Rounded.ReceiptLong,
        title = "Giao dịch chia theo ngày",
        description = "Danh sách giao dịch được nhóm theo từng ngày kèm số lượng giao dịch, dễ theo dõi và đối chiếu hơn. Mỗi khoản vẫn hiển thị số dư sau giao dịch.",
        tag = "Cải tiến",
        tone = AboutTone.TRANSFER,
    ),
    WhatsNewItem(
        icon = Icons.Rounded.AutoAwesome,
        title = "Thêm chi tiêu nhanh thông minh",
        description = "Nhập câu tự nhiên, dùng máy tính tiền, nhập bằng giọng nói hoặc quét hóa đơn. Ứng dụng tự nhận diện số tiền, danh mục và ví; ví được phát hiện sẽ được chọn sẵn.",
        tag = "Cải tiến",
        tone = AboutTone.WARNING,
    ),
    WhatsNewItem(
        icon = Icons.AutoMirrored.Rounded.TrendingUp,
        title = "Theo dõi hóa đơn theo thời gian",
        description = "So sánh chi tiêu của tối đa 20 danh mục theo ngày, tuần hoặc tháng trên cùng một biểu đồ, kèm tổng chi và bảng số liệu theo từng kỳ.",
        tag = "Mới",
        tone = AboutTone.EXPENSE,
    ),
    WhatsNewItem(
        icon = Icons.Rounded.Savings,
        title = "Tài sản ròng và giá thị trường",
        description = "Theo dõi vàng, bạc và các ngoại tệ phổ biến theo giá tham chiếu, xem lịch sử biến động và cộng số dư ví vào tổng tài sản ước tính.",
        tag = "Mới",
        tone = AboutTone.INCOME,
    ),
    WhatsNewItem(
        icon = Icons.Rounded.Calculate,
        title = "Tính lương có ngày lễ",
        description = "Bổ sung số giờ chuẩn và giờ làm ngày lễ; tiền làm ngày lễ được tính theo lương giờ × số giờ lễ × 4, giúp ước tính thực lĩnh sát hơn.",
        tag = "Cải tiến",
        tone = AboutTone.PRIMARY,
    ),
    WhatsNewItem(
        icon = Icons.AutoMirrored.Rounded.Send,
        title = "Telegram và thông báo",
        description = "Liên kết bot Telegram để tạo giao dịch bằng tin nhắn với ví và danh mục mặc định. Trung tâm thông báo và cảnh báo ngân sách giúp bạn không bỏ lỡ khoản quan trọng.",
        tag = "Mới",
        tone = AboutTone.TRANSFER,
    ),
)

@Composable
fun WhatsNewScreen(
    onBack: () -> Unit,
    onOpenAllFeatures: () -> Unit,
) {
    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Có gì mới",
            subtitle = "Phiên bản ${BuildConfig.VERSION_NAME}",
            onBack = onBack,
        )

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 88.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                AboutHeroCard(
                    icon = Icons.Rounded.NewReleases,
                    eyebrow = "Bản cập nhật mới nhất",
                    title = "Những cải tiến ở phiên bản mới",
                    description = "Ứng dụng vừa được nâng cấp với nhiều tiện ích giúp việc theo dõi tài chính nhanh và trực quan hơn.",
                    note = "Một số tính năng có thể khác nhau giữa Web và Android.",
                ) {
                    Spacer(Modifier.height(14.dp))
                    Button(
                        onClick = onOpenAllFeatures,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Icon(Icons.Rounded.Apps, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.size(8.dp))
                        Text("Khám phá tất cả tính năng")
                    }
                }
            }

            whatsNewItems.forEach { item ->
                item {
                    WhatsNewCard(item)
                }
            }
        }
    }
}

@Composable
private fun WhatsNewCard(item: WhatsNewItem) {
    val accent = item.tone.accent()
    val semantic = WalletThemeTokens.colors
    MinimalCard(
        modifier = Modifier.fillMaxWidth(),
        cornerRadius = 18.dp,
        contentPadding = 16.dp,
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.Top,
        ) {
            Surface(
                modifier = Modifier.size(42.dp),
                shape = RoundedCornerShape(12.dp),
                color = accent.soft,
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = item.icon,
                        contentDescription = null,
                        tint = accent.tint,
                        modifier = Modifier.size(21.dp),
                    )
                }
            }
            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(5.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = item.title,
                        style = MaterialTheme.typography.titleMedium,
                        modifier = Modifier.weight(1f),
                    )
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = if (item.tag == "Mới") semantic.primarySoft else MaterialTheme.colorScheme.surfaceVariant,
                    ) {
                        Text(
                            text = item.tag,
                            style = MaterialTheme.typography.labelSmall,
                            color = if (item.tag == "Mới") MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                        )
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
}
