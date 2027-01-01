package com.example.wallet.ui.screens.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.ManageAccounts
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.wallet.data.model.AdminUser
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.EmptyStateView
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.theme.WalletThemeTokens

@Composable
fun AdminUsersScreen(
    state: WalletUiState,
    onBack: () -> Unit,
    onLoadUsers: (String) -> Unit,
    onSaveUser: (editingId: Long?, name: String, email: String, password: String?, onComplete: () -> Unit) -> Unit,
    onDeleteUser: (Long) -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var searchQuery by remember { mutableStateOf("") }
    var showFormSheet by remember { mutableStateOf(false) }
    var editingUser by remember { mutableStateOf<AdminUser?>(null) }
    var pendingDeleteUser by remember { mutableStateOf<AdminUser?>(null) }

    LaunchedEffect(Unit) {
        onLoadUsers("")
    }

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Quản lý người dùng",
            subtitle = "${state.adminUsers.size} tài khoản",
            onBack = onBack,
            actions = {
                IconButton(
                    onClick = {
                        editingUser = null
                        showFormSheet = true
                    },
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = tr("Thêm tài khoản"))
                }
            },
        )

        OutlinedTextField(
            value = searchQuery,
            onValueChange = {
                searchQuery = it
                onLoadUsers(it)
            },
            placeholder = { Text("Tìm theo tên hoặc email...") },
            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
            trailingIcon = {
                if (searchQuery.isNotEmpty()) {
                    IconButton(
                        onClick = {
                            searchQuery = ""
                            onLoadUsers("")
                        },
                    ) {
                        Icon(Icons.Rounded.Close, contentDescription = tr("Xóa tìm kiếm"))
                    }
                }
            },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = MaterialTheme.colorScheme.primary,
                unfocusedBorderColor = semantic.border,
            ),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp),
        )

        Spacer(Modifier.height(10.dp))

        PullToRefreshBox(
            isRefreshing = state.adminUsersLoading && state.adminUsers.isNotEmpty(),
            onRefresh = { onLoadUsers(searchQuery) },
            modifier = Modifier.weight(1f),
        ) {
            when {
                state.adminUsersLoading && state.adminUsers.isEmpty() -> {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator()
                    }
                }
                state.adminUsers.isEmpty() -> {
                    Box(Modifier.padding(20.dp)) {
                        EmptyStateView(
                            title = "Không tìm thấy người dùng",
                            subtitle = "Thử từ khóa khác hoặc tạo tài khoản mới.",
                            icon = Icons.Rounded.ManageAccounts,
                            actionLabel = "Thêm tài khoản",
                            onAction = {
                                editingUser = null
                                showFormSheet = true
                            },
                        )
                    }
                }
                else -> {
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 88.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        items(state.adminUsers, key = { it.id }) { user ->
                            val isSelf = user.id == state.session?.id
                            MinimalCard {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        ) {
                                            Text(
                                                user.name,
                                                style = MaterialTheme.typography.titleMedium,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                                modifier = Modifier.weight(1f, fill = false),
                                            )
                                            Surface(
                                                shape = RoundedCornerShape(6.dp),
                                                color = if (user.type == "admin") semantic.primarySoft else MaterialTheme.colorScheme.surfaceVariant,
                                            ) {
                                                Text(
                                                    if (user.type == "admin") "Admin" else "User",
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = if (user.type == "admin") MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                                    modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                                                )
                                            }
                                        }
                                        Text(
                                            user.email,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                    }

                                    Row {
                                        IconButton(
                                            onClick = {
                                                editingUser = user
                                                showFormSheet = true
                                            },
                                            modifier = Modifier.size(36.dp),
                                        ) {
                                            Icon(Icons.Rounded.Edit, contentDescription = tr("Sửa"), modifier = Modifier.size(19.dp))
                                        }
                                        if (!isSelf) {
                                            IconButton(
                                                onClick = { pendingDeleteUser = user },
                                                modifier = Modifier.size(36.dp),
                                            ) {
                                                Icon(
                                                    Icons.Rounded.DeleteOutline,
                                                    contentDescription = tr("Xóa"),
                                                    tint = semantic.expense,
                                                    modifier = Modifier.size(19.dp),
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showFormSheet) {
        AdminUserFormSheet(
            editing = editingUser,
            busy = state.mutating,
            onSave = { name, email, password ->
                onSaveUser(editingUser?.id, name, email, password) {
                    showFormSheet = false
                }
            },
            onDismiss = { showFormSheet = false },
        )
    }

    pendingDeleteUser?.let { user ->
        ConfirmActionDialog(
            title = "Xóa tài khoản ${user.name}?",
            message = "Tài khoản ${user.email} và dữ liệu liên quan sẽ bị xóa vĩnh viễn.",
            confirmLabel = "Xóa tài khoản",
            destructive = true,
            onConfirm = {
                onDeleteUser(user.id)
                pendingDeleteUser = null
            },
            onDismiss = { pendingDeleteUser = null },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AdminUserFormSheet(
    editing: AdminUser?,
    busy: Boolean,
    onSave: (name: String, email: String, password: String?) -> Unit,
    onDismiss: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var name by remember(editing) { mutableStateOf(editing?.name.orEmpty()) }
    var email by remember(editing) { mutableStateOf(editing?.email.orEmpty()) }
    var password by remember(editing) { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        containerColor = MaterialTheme.colorScheme.surface,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .imePadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(
                if (editing == null) "Thêm người dùng" else "Cập nhật người dùng",
                style = MaterialTheme.typography.titleLarge,
            )

            OutlinedTextField(
                value = name,
                onValueChange = {
                    name = it
                    errorMsg = null
                },
                label = { Text("Họ tên") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = semantic.border,
                ),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = email,
                onValueChange = {
                    email = it
                    errorMsg = null
                },
                label = { Text("Email") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = semantic.border,
                ),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = password,
                onValueChange = {
                    password = it
                    errorMsg = null
                },
                label = {
                    Text(if (editing == null) "Mật khẩu" else "Mật khẩu mới (để trống nếu giữ nguyên)")
                },
                singleLine = true,
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = semantic.border,
                ),
                modifier = Modifier.fillMaxWidth(),
            )

            if (errorMsg != null) {
                Text(errorMsg!!, style = MaterialTheme.typography.bodySmall, color = semantic.expense)
            }

            Button(
                onClick = {
                    when {
                        name.isBlank() -> errorMsg = "Vui lòng nhập họ tên."
                        email.isBlank() || !email.contains("@") -> errorMsg = "Email không hợp lệ."
                        editing == null && password.length < 6 -> errorMsg = "Mật khẩu tối thiểu 6 ký tự."
                        editing != null && password.isNotEmpty() && password.length < 6 ->
                            errorMsg = "Mật khẩu mới tối thiểu 6 ký tự."
                        else -> onSave(name.trim(), email.trim(), password.ifBlank { null })
                    }
                },
                enabled = !busy,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
            ) {
                if (busy) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(20.dp),
                        strokeWidth = 2.dp,
                        color = MaterialTheme.colorScheme.onPrimary,
                    )
                } else {
                    Text(if (editing == null) "Tạo tài khoản" else "Lưu thay đổi")
                }
            }
        }
    }
}
