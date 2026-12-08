package com.example.wallet.ui.screens.settings

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.DeleteForever
import androidx.compose.material.icons.rounded.ManageAccounts
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.wallet.data.model.ThemePreference
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.theme.WalletThemeTokens

@Composable
fun SettingsScreen(
    state: WalletUiState,
    onBack: () -> Unit,
    onThemeChange: (ThemePreference) -> Unit,
    onOpenAdminUsers: () -> Unit,
    onResetData: () -> Unit,
    onLogout: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var confirmReset by remember { mutableStateOf(false) }
    var confirmLogout by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Cài đặt",
            subtitle = "Giao diện, tài khoản & dữ liệu",
            onBack = onBack,
        )

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 88.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item {
                MinimalCard {
                    Text("Tài khoản", style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                state.session?.name.orEmpty().ifBlank { "Người dùng" },
                                style = MaterialTheme.typography.titleSmall,
                            )
                            Text(
                                state.session?.email.orEmpty(),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        if (state.session?.isAdmin == true) {
                            Surface(shape = RoundedCornerShape(8.dp), color = semantic.primarySoft) {
                                Text(
                                    "Quản trị viên",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                                )
                            }
                        }
                    }
                }
            }

            item {
                MinimalCard {
                    Text("Giao diện hiển thị", style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(10.dp))
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        ThemePreference.entries.forEach { pref ->
                            val selected = pref == state.themePreference
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = if (selected) semantic.primarySoft else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f),
                                border = if (selected) BorderStroke(1.dp, MaterialTheme.colorScheme.primary) else null,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onThemeChange(pref) },
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        pref.label,
                                        style = MaterialTheme.typography.bodyMedium.copy(
                                            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                                        ),
                                    )
                                    if (selected) {
                                        Icon(
                                            Icons.Rounded.Check,
                                            contentDescription = null,
                                            tint = MaterialTheme.colorScheme.primary,
                                            modifier = Modifier.size(18.dp),
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            if (state.session?.isAdmin == true) {
                item {
                    MinimalCard(onClick = onOpenAdminUsers) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(
                                    Icons.Rounded.ManageAccounts,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary,
                                )
                                Column {
                                    Text("Quản lý người dùng", style = MaterialTheme.typography.titleSmall)
                                    Text(
                                        "Xem, thêm, sửa, xóa tài khoản hệ thống",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                            }
                            Icon(Icons.Rounded.ChevronRight, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }

            item {
                MinimalCard(borderColor = semantic.expense.copy(alpha = 0.35f)) {
                    Text(
                        "Vùng nguy hiểm",
                        style = MaterialTheme.typography.titleMedium,
                        color = semantic.expense,
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        "Xóa toàn bộ ví, giao dịch, danh mục, ngân sách và sự kiện trên tài khoản hiện tại. Không thể hoàn tác.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Spacer(Modifier.height(12.dp))
                    OutlinedButton(
                        onClick = { confirmReset = true },
                        enabled = !state.mutating,
                        border = BorderStroke(1.dp, semantic.expense),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = semantic.expense),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Icon(Icons.Rounded.DeleteForever, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Xóa toàn bộ dữ liệu tài chính")
                    }
                }
            }

            item {
                OutlinedButton(
                    onClick = { confirmLogout = true },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                ) {
                    Icon(Icons.AutoMirrored.Rounded.Logout, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("Đăng xuất")
                }
            }
        }
    }

    if (confirmReset) {
        ConfirmActionDialog(
            title = "Xóa toàn bộ dữ liệu tài chính?",
            message = "Tất cả ví, giao dịch, danh mục, ngân sách và sự kiện sẽ bị xóa vĩnh viễn và không thể khôi phục.",
            confirmLabel = "Xóa toàn bộ",
            destructive = true,
            onConfirm = {
                confirmReset = false
                onResetData()
            },
            onDismiss = { confirmReset = false },
        )
    }

    if (confirmLogout) {
        ConfirmActionDialog(
            title = "Đăng xuất tài khoản?",
            message = "Bạn sẽ quay về màn hình đăng nhập.",
            confirmLabel = "Đăng xuất",
            destructive = false,
            onConfirm = {
                confirmLogout = false
                onLogout()
            },
            onDismiss = { confirmLogout = false },
        )
    }
}
