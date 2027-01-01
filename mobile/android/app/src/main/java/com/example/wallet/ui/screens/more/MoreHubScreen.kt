package com.example.wallet.ui.screens.more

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
import androidx.compose.material.icons.rounded.Calculate
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Category
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.ManageAccounts
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.Savings
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.wallet.BuildConfig
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.HelpOutline
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.i18n.tr
import com.example.wallet.ui.theme.WalletThemeTokens

enum class SecondaryRoute {
    REPORTS, FAMILY, PAYMENTS, NOTIFICATIONS, NET_WORTH,
    BUDGETS,
    CATEGORIES,
    EVENTS,
    LOANS,
    SPLIT_EXPENSES,
    BILL_TRACKING,
    SALARY,
    WHATS_NEW,
    ALL_FEATURES,
    DONATE, TOUR,
    ADMIN_USERS,
    SETTINGS,
}

internal data class HubTile(
    val route: SecondaryRoute,
    val title: String,
    val subtitle: String,
    val icon: ImageVector,
    val tint: Color,
    val softBg: Color,
)

@Composable
internal fun moreTiles(state: WalletUiState): List<HubTile> {
    val semantic = WalletThemeTokens.colors
    val pendingLoans = state.loanTransactions.count {
        (it.loanType == "borrowing" || it.loanType == "lending") && it.status == "pending"
    }

    return buildList {
        add(HubTile(SecondaryRoute.WHATS_NEW, "Có gì mới", "Cải tiến phiên bản ${BuildConfig.VERSION_NAME}", Icons.Rounded.AutoAwesome, semantic.warning, semantic.warningSoft))
        add(HubTile(SecondaryRoute.ALL_FEATURES, "Tất cả tính năng", "Khám phá mọi công cụ", Icons.Rounded.Apps, MaterialTheme.colorScheme.primary, semantic.primarySoft))
        add(HubTile(SecondaryRoute.TOUR, "Hướng dẫn sử dụng", "Tra cứu từng menu", Icons.Rounded.HelpOutline, semantic.transfer, semantic.transferSoft))
        add(HubTile(SecondaryRoute.DONATE, "Donate", "Ủng hộ qua MoMo", Icons.Rounded.Favorite, semantic.expense, semantic.expenseSoft))
        add(HubTile(SecondaryRoute.NET_WORTH, "Tài sản ròng", "Vàng, bạc và ngoại tệ", Icons.Rounded.AccountBalanceWallet, semantic.income, semantic.incomeSoft))
        add(HubTile(SecondaryRoute.NOTIFICATIONS, "Thông báo", "${state.unreadNotificationCount} chưa đọc", Icons.Rounded.Notifications, semantic.warning, semantic.warningSoft))
        add(HubTile(SecondaryRoute.PAYMENTS, "Lịch thanh toán", "Thẻ tín dụng và đăng ký", Icons.Rounded.Event, semantic.warning, semantic.warningSoft))
        add(HubTile(SecondaryRoute.REPORTS, "Báo cáo", "Quý, năm, ví và danh mục", Icons.Rounded.Savings, semantic.income, semantic.incomeSoft))
        add(HubTile(SecondaryRoute.FAMILY, "Gia đình", "Ví chung và thu chi", Icons.Rounded.Groups, semantic.transfer, semantic.transferSoft))
        add(
            HubTile(
                route = SecondaryRoute.BUDGETS,
                title = "Ngân sách",
                subtitle = "${state.budgetDrafts.size} danh mục tháng",
                icon = Icons.Rounded.Savings,
                tint = MaterialTheme.colorScheme.primary,
                softBg = semantic.primarySoft,
            )
        )
        add(
            HubTile(
                route = SecondaryRoute.CATEGORIES,
                title = "Danh mục",
                subtitle = "${state.categories.size} danh mục",
                icon = Icons.Rounded.Category,
                tint = semantic.transfer,
                softBg = semantic.transferSoft,
            )
        )
        add(
            HubTile(
                route = SecondaryRoute.EVENTS,
                title = "Sự kiện",
                subtitle = "${state.events.count { !it.isCompleted }} đang diễn ra",
                icon = Icons.Rounded.Event,
                tint = semantic.income,
                softBg = semantic.incomeSoft,
            )
        )
        add(
            HubTile(
                route = SecondaryRoute.LOANS,
                title = "Vay nợ",
                subtitle = if (pendingLoans > 0) "$pendingLoans chưa tất toán" else "Đi vay & cho vay",
                icon = Icons.Rounded.VolunteerActivism,
                tint = semantic.warning,
                softBg = semantic.warningSoft,
            )
        )
        add(
            HubTile(
                route = SecondaryRoute.SPLIT_EXPENSES,
                title = "Chia tiền nhóm",
                subtitle = "${state.splitEvents.size} nhóm đã lưu",
                icon = Icons.Rounded.Groups,
                tint = semantic.expense,
                softBg = semantic.expenseSoft,
            )
        )
        add(
            HubTile(
                route = SecondaryRoute.BILL_TRACKING,
                title = "Theo dõi hóa đơn",
                subtitle = "Chi tiêu theo danh mục và kỳ",
                icon = Icons.AutoMirrored.Rounded.ReceiptLong,
                tint = semantic.expense,
                softBg = semantic.expenseSoft,
            )
        )
        add(
            HubTile(
                route = SecondaryRoute.SALARY,
                title = "Tính lương",
                subtitle = "Ước tính thực lĩnh",
                icon = Icons.Rounded.Calculate,
                tint = MaterialTheme.colorScheme.primary,
                softBg = semantic.primarySoft,
            )
        )
        if (state.session?.isAdmin == true) {
            add(
                HubTile(
                    route = SecondaryRoute.ADMIN_USERS,
                    title = "Người dùng",
                    subtitle = "Quản trị hệ thống",
                    icon = Icons.Rounded.ManageAccounts,
                    tint = semantic.transfer,
                    softBg = semantic.transferSoft,
                )
            )
        }
        add(
            HubTile(
                route = SecondaryRoute.SETTINGS,
                title = "Cài đặt",
                subtitle = state.themePreference.label,
                icon = Icons.Rounded.Settings,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                softBg = MaterialTheme.colorScheme.surfaceVariant,
            )
        )
    }

}

@Composable
fun MoreHubScreen(
    state: WalletUiState,
    onOpenRoute: (SecondaryRoute) -> Unit,
) {
    val tiles = moreTiles(state)
    val semantic = WalletThemeTokens.colors
    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column {
                Text("Mở rộng", style = MaterialTheme.typography.titleLarge)
                Text(
                    "Lập kế hoạch, tiện ích & cài đặt",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            IconButton(onClick = { onOpenRoute(SecondaryRoute.SETTINGS) }) {
                Icon(Icons.Rounded.Settings, contentDescription = tr("Cài đặt"))
            }
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 104.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                val userName = state.session?.name.orEmpty().ifBlank { "Người dùng" }
                val initials = userName.split(" ")
                    .filter { it.isNotBlank() }
                    .takeLast(2)
                    .joinToString("") { it.first().uppercaseChar().toString() }
                    .ifBlank { "U" }

                MinimalCard(onClick = { onOpenRoute(SecondaryRoute.SETTINGS) }) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        Surface(
                            modifier = Modifier.size(46.dp),
                            shape = CircleShape,
                            color = semantic.primarySoft,
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(
                                    initials,
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                    color = MaterialTheme.colorScheme.primary,
                                )
                            }
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                userName,
                                style = MaterialTheme.typography.titleMedium,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text(
                                state.session?.email.orEmpty(),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                        if (state.session?.isAdmin == true) {
                            Surface(shape = RoundedCornerShape(8.dp), color = semantic.primarySoft) {
                                Text(
                                    "Admin",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                                )
                            }
                        }
                    }
                }
            }

            val rows = tiles.chunked(2)
            items(rows.size) { rowIndex ->
                val pair = rows[rowIndex]
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    pair.forEach { tile ->
                        HubTileCard(
                            tile = tile,
                            onClick = { onOpenRoute(tile.route) },
                            modifier = Modifier.weight(1f),
                        )
                    }
                    if (pair.size == 1) {
                        Spacer(modifier = Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

@Composable
private fun HubTileCard(
    tile: HubTile,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    MinimalCard(onClick = onClick, modifier = modifier) {
        Surface(
            modifier = Modifier.size(42.dp),
            shape = RoundedCornerShape(12.dp),
            color = tile.softBg,
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    tile.icon,
                    contentDescription = null,
                    tint = tile.tint,
                    modifier = Modifier.size(22.dp),
                )
            }
        }
        Spacer(Modifier.height(14.dp))
        Text(
            tile.title,
            style = MaterialTheme.typography.titleMedium,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Spacer(Modifier.height(2.dp))
        Text(
            tile.subtitle,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}
