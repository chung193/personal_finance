package com.example.wallet.ui.screens.settings

import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.DisposableEffect
import androidx.compose.material3.Switch
import androidx.core.app.NotificationManagerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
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
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.wallet.R
import com.example.wallet.data.local.AppearanceSettings
import com.example.wallet.data.local.AppearanceStore
import com.example.wallet.data.local.parseHexColor
import com.example.wallet.data.model.AppLanguage
import com.example.wallet.data.model.TelegramSettings
import com.example.wallet.data.model.ThemePreference
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.FinanceLogo
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.i18n.LanguageSelector
import com.example.wallet.ui.theme.WalletThemeTokens
import kotlinx.coroutines.delay
import kotlin.math.roundToInt

private fun normalizeHex(value: String): String? {
    val hex = value.trim().removePrefix("#")
    if (hex.length != 6) return null
    return hex.toLongOrNull(16)?.let { "#${it.toString(16).uppercase().padStart(6, '0')}" }
}

@Composable
private fun ColorControl(
    label: String,
    value: String,
    onColorChange: (String) -> Unit,
) {
    var text by remember(value) { mutableStateOf(value) }
    OutlinedTextField(
        value = text,
        onValueChange = { input ->
            text = input
            normalizeHex(input)?.let { normalized ->
                text = normalized
                onColorChange(normalized)
            }
        },
        label = { Text(label) },
        singleLine = true,
        leadingIcon = {
            Box(
                Modifier
                    .size(18.dp)
                    .clip(RoundedCornerShape(4.dp))
                    .background(parseHexColor(text, Color.Gray)),
            )
        },
        modifier = Modifier.fillMaxWidth(),
    )
}

@Composable
private fun AppearanceImage(
    path: String,
    contentDescription: String,
    modifier: Modifier,
) {
    val bitmap = remember(path) {
        if (path.isBlank()) null else runCatching { BitmapFactory.decodeFile(path)?.asImageBitmap() }.getOrNull()
    }
    if (bitmap != null) {
        Image(
            bitmap = bitmap,
            contentDescription = contentDescription,
            contentScale = ContentScale.Fit,
            modifier = modifier,
        )
    } else {
        Image(
            painter = painterResource(R.drawable.only_logo),
            contentDescription = contentDescription,
            contentScale = ContentScale.Fit,
            modifier = modifier,
        )
    }
}

@Composable
private fun IdSelector(
    label: String,
    selectedId: Long?,
    options: List<Pair<Long, String>>,
    placeholder: String,
    onSelect: (Long?) -> Unit,
) {
    var expanded by remember { mutableStateOf(false) }
    val selectedLabel = options.firstOrNull { it.first == selectedId }?.second ?: placeholder
    Column {
        Text(label, style = MaterialTheme.typography.labelMedium)
        Spacer(Modifier.height(4.dp))
        Box {
            OutlinedButton(
                onClick = { expanded = true },
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.onSurface),
            ) {
                Text(selectedLabel, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            DropdownMenu(
                expanded = expanded,
                onDismissRequest = { expanded = false },
                modifier = Modifier.fillMaxWidth(),
            ) {
                DropdownMenuItem(
                    text = { Text(placeholder) },
                    onClick = {
                        onSelect(null)
                        expanded = false
                    },
                )
                options.forEach { (id, name) ->
                    DropdownMenuItem(
                        text = { Text(name) },
                        onClick = {
                            onSelect(id)
                            expanded = false
                        },
                    )
                }
            }
        }
    }
}

@Composable
fun SettingsScreen(
    state: WalletUiState,
    onBack: () -> Unit,
    onLanguageChange: (AppLanguage) -> Unit,
    onThemeChange: (ThemePreference) -> Unit,
    onUpdateAppearance: (transform: (AppearanceSettings) -> AppearanceSettings) -> Unit,
    onResetAppearance: () -> Unit,
    onLoadTelegram: () -> Unit,
    onPollTelegram: () -> Unit,
    onUpdateTelegram: (transform: (TelegramSettings) -> TelegramSettings) -> Unit,
    onSaveTelegram: () -> Unit,
    onCreateTelegramLink: (String) -> Unit,
    onDisconnectTelegram: () -> Unit,
    onClearTelegramMessage: () -> Unit,
    onSetAutoFillEnabled: (Boolean) -> Unit,
    onOpenAdminUsers: () -> Unit,
    onResetData: () -> Unit,
    onLogout: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    val context = LocalContext.current
    val appearanceStore = remember(context) { AppearanceStore(context) }
    var confirmReset by remember { mutableStateOf(false) }
    var confirmLogout by remember { mutableStateOf(false) }
    var appearanceError by remember { mutableStateOf<String?>(null) }
    var imageTarget by remember { mutableStateOf<String?>(null) }
    var notificationAccessGranted by remember { mutableStateOf(hasNotificationListenerAccess(context)) }
    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                notificationAccessGranted = hasNotificationListenerAccess(context)
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    val darkTheme = when (state.themePreference) {
        ThemePreference.SYSTEM -> isSystemInDarkTheme()
        ThemePreference.LIGHT -> false
        ThemePreference.DARK -> true
    }
    val mode = if (darkTheme) AppearanceSettings.DARK else AppearanceSettings.LIGHT
    val defaults = AppearanceSettings.DEFAULT_COLORS[mode].orEmpty()
    val modeColors = state.appearance.colorsFor(mode)

    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        val target = imageTarget
        imageTarget = null
        if (uri == null || target.isNullOrBlank()) return@rememberLauncherForActivityResult
        val path = appearanceStore.saveImage(uri, target)
        if (path == null) {
            appearanceError = "Chỉ nhận ảnh PNG, JPG, WebP hoặc ICO, tối đa 512 KB."
            return@rememberLauncherForActivityResult
        }
        appearanceError = null
        val previous = if (target == "logo") state.appearance.logoPath else state.appearance.faviconPath
        if (previous != path) appearanceStore.deleteImage(previous)
        onUpdateAppearance { settings ->
            if (target == "logo") settings.copy(logoPath = path)
            else settings.copy(faviconPath = path)
        }
    }

    fun setColor(key: String, value: String) {
        onUpdateAppearance { settings ->
            val updated = settings.colors[mode].orEmpty() + (key to value)
            settings.copy(colors = settings.colors + (mode to updated))
        }
    }

    fun removeImage(target: String) {
        val path = if (target == "logo") state.appearance.logoPath else state.appearance.faviconPath
        appearanceStore.deleteImage(path)
        onUpdateAppearance { settings ->
            if (target == "logo") settings.copy(logoPath = "") else settings.copy(faviconPath = "")
        }
    }

    LaunchedEffect(Unit) { onLoadTelegram() }
    var botToken by remember { mutableStateOf("") }

    val linkCode = state.telegramLink?.code
    LaunchedEffect(linkCode, state.telegram.connected) {
        if (linkCode != null && !state.telegram.connected) {
            repeat(200) {
                delay(3000L)
                onPollTelegram()
            }
        }
    }

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Cài đặt",
            subtitle = "Giao diện, ngôn ngữ & dữ liệu",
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
                    Text("Ngôn ngữ", style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(10.dp))
                    LanguageSelector(
                        current = state.language,
                        onSelect = onLanguageChange,
                    )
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

            item {
                MinimalCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Giao diện của bạn", style = MaterialTheme.typography.titleMedium)
                            Text(
                                if (darkTheme) "Đang chỉnh màu cho chế độ tối."
                                else "Đang chỉnh màu cho chế độ sáng.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        OutlinedButton(onClick = onResetAppearance) { Text("Đặt lại") }
                    }

                    Spacer(Modifier.height(14.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Cỡ chữ", style = MaterialTheme.typography.bodyMedium)
                        Text(
                            "${state.appearance.fontSize}px",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }
                    Slider(
                        value = state.appearance.fontSize.toFloat(),
                        onValueChange = { value ->
                            onUpdateAppearance { it.copy(fontSize = value.roundToInt().coerceIn(14, 20)) }
                        },
                        valueRange = 14f..20f,
                        steps = 5,
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text("Nhỏ", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text("Lớn", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }

                    Spacer(Modifier.height(10.dp))
                    AppearanceSettings.COLOR_KEYS.forEach { (key, label) ->
                        ColorControl(
                            label = label,
                            value = modeColors[key] ?: defaults[key] ?: "#000000",
                            onColorChange = { value -> setColor(key, value) },
                        )
                        Spacer(Modifier.height(6.dp))
                    }

                    Spacer(Modifier.height(6.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Nút tạo nhanh trên mọi màn hình", style = MaterialTheme.typography.bodyMedium)
                            Text(
                                "Hiện nút + để thêm giao dịch nhanh.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Checkbox(
                            checked = state.appearance.quickTransactionButton,
                            onCheckedChange = { checked ->
                                onUpdateAppearance { it.copy(quickTransactionButton = checked) }
                            },
                        )
                    }

                    Spacer(Modifier.height(12.dp))
                    Text("Logo ứng dụng", style = MaterialTheme.typography.titleSmall)
                    Spacer(Modifier.height(6.dp))
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        FinanceLogo(
                            logoPath = state.appearance.logoPath,
                            contentDescription = tr("Logo xem trước"),
                            modifier = Modifier.width(150.dp),
                        )
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            OutlinedButton(onClick = { imageTarget = "logo"; imagePicker.launch("image/*") }) {
                                Text("Tải logo")
                            }
                            if (state.appearance.logoPath.isNotBlank()) {
                                OutlinedButton(onClick = { removeImage("logo") }) { Text("Xóa") }
                            }
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    Text("Favicon", style = MaterialTheme.typography.titleSmall)
                    Spacer(Modifier.height(6.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        AppearanceImage(
                            path = state.appearance.faviconPath,
                            contentDescription = tr("Favicon xem trước"),
                            modifier = Modifier.size(40.dp),
                        )
                        OutlinedButton(onClick = { imageTarget = "favicon"; imagePicker.launch("image/*") }) {
                            Text("Tải favicon")
                        }
                        if (state.appearance.faviconPath.isNotBlank()) {
                            OutlinedButton(onClick = { removeImage("favicon") }) { Text("Xóa") }
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(
                        "Ảnh PNG, JPG, WebP hoặc ICO, tối đa 512 KB mỗi ảnh.",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    if (appearanceError != null) {
                        Text(
                            appearanceError.orEmpty(),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.error,
                        )
                    }
                }
            }

            item {
                MinimalCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Tự động điền từ thông báo", style = MaterialTheme.typography.titleMedium)
                            Text(
                                "Đọc biến động số dư MoMo và ứng dụng ngân hàng để điền sẵn giao dịch.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Switch(
                            checked = state.autoFillEnabled,
                            onCheckedChange = onSetAutoFillEnabled,
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = if (notificationAccessGranted) semantic.incomeSoft
                        else MaterialTheme.colorScheme.surfaceVariant,
                    ) {
                        Text(
                            if (notificationAccessGranted) "Đã có quyền đọc thông báo"
                            else "Chưa có quyền đọc thông báo",
                            style = MaterialTheme.typography.labelSmall,
                            color = if (notificationAccessGranted) semantic.income
                            else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                    Text(
                        "Khi bật, ứng dụng sẽ nhận diện số tiền, chiều thu/chi và nội dung từ thông báo MoMo hoặc ngân hàng để mở sẵn mẫu giao dịch. Dữ liệu thông báo chỉ được xử lý trên thiết bị.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    if (state.pendingAutoFills.isNotEmpty()) {
                        Spacer(Modifier.height(8.dp))
                        Text(
                            "${state.pendingAutoFills.size} giao dịch đang chờ điền sẵn.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                    OutlinedButton(
                        onClick = {
                            runCatching {
                                context.startActivity(
                                    Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
                                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                                )
                            }
                        },
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            if (notificationAccessGranted) "Quản lý quyền đọc thông báo"
                            else "Mở cài đặt quyền đọc thông báo",
                        )
                    }
                }
            }

            item {
                MinimalCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Telegram", style = MaterialTheme.typography.titleMedium)
                            Text(
                                "Gửi tin nhắn cho bot để tạo giao dịch.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        Surface(
                            shape = RoundedCornerShape(20.dp),
                            color = if (state.telegram.connected) semantic.incomeSoft
                            else MaterialTheme.colorScheme.surfaceVariant,
                        ) {
                            Text(
                                if (state.telegram.connected) "Đã kết nối" else "Chưa kết nối",
                                style = MaterialTheme.typography.labelSmall,
                                color = if (state.telegram.connected) semantic.income
                                else MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                            )
                        }
                    }

                    if (state.telegram.botUsername.isNotBlank()) Text("Bot: @${state.telegram.botUsername.removePrefix("@")}")
                    if (!state.telegram.connected && !state.telegram.personal) {
                        Text("1. Tạo bot riêng với /newbot, đặt tên và username kết thúc bằng bot. Dùng bot mới vì kết nối sẽ thay webhook hiện tại.")
                        OutlinedButton(onClick = {
                            runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://t.me/BotFather"))) }
                        }) { Text("Mở @BotFather") }
                        OutlinedTextField(
                            value = botToken, onValueChange = { botToken = it }, singleLine = true,
                            enabled = state.telegram.httpsReady && !state.telegramBusy,
                            modifier = Modifier.fillMaxWidth(), label = { Text("Token bot riêng") },
                            visualTransformation = androidx.compose.ui.text.input.PasswordVisualTransformation(),
                            supportingText = { Text(if (state.telegram.sharedConfigured) "Để trống để dùng bot chung." else "Token được mã hóa trên máy chủ. Không chia sẻ token.") },
                        )
                    }
                    if (!state.telegram.connected) Text("2. Chọn ví cá nhân và danh mục thu chi, bấm Kết nối, mở Telegram rồi bấm Start.")
                    Text("Nhắn riêng: 50k cà phê · thu 2tr lương · chi 50000 Ăn uống Đà Lạt Tiền mặt. Tên ví ở cuối.")
                    Text("Chọn Thu/Chi, Danh mục, Sự kiện và Ví ngay dưới bản nháp trong Telegram. Bấm Lưu để ghi tiền hoặc Hủy để bỏ. Bản nháp hết hạn sau 15 phút. Gửi /help để xem mẫu.")
                    Spacer(Modifier.height(14.dp))
                    IdSelector(
                        label = "Ví mặc định",
                        selectedId = state.telegram.walletId,
                        options = state.wallets.map { it.id to it.name },
                        placeholder = "Chọn ví",
                        onSelect = { id -> onUpdateTelegram { it.copy(walletId = id) } },
                    )
                    Spacer(Modifier.height(10.dp))
                    IdSelector(
                        label = "Danh mục chi",
                        selectedId = state.telegram.expenseCategoryId,
                        options = state.categories.filter { it.type == "expense" }.map { it.id to it.name },
                        placeholder = "Chọn danh mục chi",
                        onSelect = { id -> onUpdateTelegram { it.copy(expenseCategoryId = id) } },
                    )
                    Spacer(Modifier.height(10.dp))
                    IdSelector(
                        label = "Danh mục thu",
                        selectedId = state.telegram.incomeCategoryId,
                        options = state.categories.filter { it.type == "income" }.map { it.id to it.name },
                        placeholder = "Chọn danh mục thu",
                        onSelect = { id -> onUpdateTelegram { it.copy(incomeCategoryId = id) } },
                    )

                    Spacer(Modifier.height(14.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedButton(
                            onClick = onSaveTelegram,
                            enabled = !state.telegramBusy && state.telegram.walletId != null &&
                                state.telegram.expenseCategoryId != null && state.telegram.incomeCategoryId != null,
                            modifier = Modifier.weight(1f),
                        ) { Text("Lưu thiết lập") }
                        if (state.telegram.connected) {
                            OutlinedButton(
                                onClick = onDisconnectTelegram,
                                enabled = !state.telegramBusy,
                                modifier = Modifier.weight(1f),
                            ) { Text("Ngắt kết nối") }
                        } else {
                            OutlinedButton(
                                onClick = { onCreateTelegramLink(botToken); botToken = "" },
                                enabled = !state.telegramBusy && state.telegram.httpsReady && (state.telegram.configured || botToken.isNotBlank()) &&
                                    state.telegram.walletId != null && state.telegram.expenseCategoryId != null &&
                                    state.telegram.incomeCategoryId != null,
                                modifier = Modifier.weight(1f),
                            ) { Text("Kết nối") }
                        }
                    }

                    if (!state.telegram.connected && (state.telegram.personal || state.telegramLink != null)) {
                        OutlinedButton(onClick = onDisconnectTelegram, enabled = !state.telegramBusy) { Text("Hủy liên kết") }
                    }
                    if (!state.telegram.httpsReady) {
                        Spacer(Modifier.height(8.dp))
                        Text(
                            "Quản trị viên cần đặt APP_URL của API thành địa chỉ HTTPS công khai.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    val link = state.telegramLink
                    if (link != null) {
                        Spacer(Modifier.height(10.dp))
                        Text(
                            "Mã liên kết dùng một lần, hết hạn sau 10 phút: ${link.code}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary,
                        )
                        if (link.startUrl.isNotBlank()) {
                            OutlinedButton(
                                onClick = {
                                    runCatching {
                                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(link.startUrl)))
                                    }
                                },
                                modifier = Modifier.fillMaxWidth(),
                            ) { Text("Mở Telegram để bắt đầu") }
                        }
                    }
                    val telegramMessage = state.telegramMessage
                    if (telegramMessage != null) {
                        Spacer(Modifier.height(8.dp))
                        Text(
                            telegramMessage,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        OutlinedButton(onClick = onClearTelegramMessage) { Text("Đóng thông báo") }
                    }
                    if (state.telegramBusy) {
                        Spacer(Modifier.height(8.dp))
                        Text("Đang xử lý…", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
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

private fun hasNotificationListenerAccess(context: Context): Boolean =
    NotificationManagerCompat.getEnabledListenerPackages(context).contains(context.packageName)
