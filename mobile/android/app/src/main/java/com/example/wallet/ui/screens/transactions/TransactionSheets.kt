package com.example.wallet.ui.screens.transactions

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.speech.RecognizerIntent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.CalendarToday
import androidx.compose.material.icons.rounded.CameraAlt
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.SubdirectoryArrowRight
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material3.Button
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.platform.LocalContext
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.example.wallet.core.CategoryIcons
import com.example.wallet.core.evaluateMoneyExpression
import com.example.wallet.core.formatDisplayDate
import com.example.wallet.core.formatMoney
import com.example.wallet.core.normalizeVietnamese
import com.example.wallet.data.model.CategoryNode
import com.example.wallet.data.model.Event
import com.example.wallet.data.model.Transaction
import com.example.wallet.data.model.Wallet
import com.example.wallet.ui.components.CategoryIconBadge
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MoneyCalculatorField
import com.example.wallet.ui.components.WalletIconBadge
import com.example.wallet.ui.theme.WalletThemeTokens
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import java.io.File
import com.example.wallet.core.parseReceiptText
import com.example.wallet.core.ReceiptLineItem
import com.example.wallet.core.spokenExpense

@Composable
fun TransactionRowCard(
    transaction: Transaction,
    selected: Boolean,
    selectionMode: Boolean,
    onClick: () -> Unit,
    onDelete: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
    showDate: Boolean = true,
) {
    val semantic = WalletThemeTokens.colors
    val isTransfer = transaction.isTransfer
    val isIncome = if (isTransfer) transaction.transferDirection == "in" else transaction.effectiveType == "income"

    val badgeTint = when {
        isTransfer -> semantic.transfer
        isIncome -> semantic.income
        else -> semantic.expense
    }
    val badgeBg = when {
        isTransfer -> semantic.transferSoft
        isIncome -> semantic.incomeSoft
        else -> semantic.expenseSoft
    }

    val title = when {
        isTransfer -> {
            val from = if (transaction.transferDirection == "in") transaction.relatedWallet?.name else transaction.wallet?.name
            val to = if (transaction.transferDirection == "in") transaction.wallet?.name else transaction.relatedWallet?.name
            "Chuyển tiền: ${from ?: "Ví"} → ${to ?: "Ví"}"
        }
        else -> transaction.category?.name?.ifBlank { null } ?: "Giao dịch"
    }

    MinimalCard(
        modifier = modifier.fillMaxWidth(),
        onClick = onClick,
        borderColor = if (selected) MaterialTheme.colorScheme.primary else semantic.border,
        containerColor = if (selected) semantic.primarySoft.copy(alpha = 0.45f) else MaterialTheme.colorScheme.surface,
        cornerRadius = 16.dp,
        contentPadding = 14.dp,
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            if (selectionMode) {
                Icon(
                    imageVector = Icons.Rounded.CheckCircle,
                    contentDescription = null,
                    tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.35f),
                    modifier = Modifier.size(24.dp),
                )
            } else if (isTransfer) {
                Surface(
                    modifier = Modifier.size(40.dp),
                    shape = RoundedCornerShape(12.dp),
                    color = badgeBg,
                ) {
                    Icon(
                        Icons.Rounded.SwapHoriz,
                        contentDescription = null,
                        tint = badgeTint,
                        modifier = Modifier.padding(9.dp),
                    )
                }
            } else {
                CategoryIconBadge(
                    iconName = transaction.category?.icon,
                    tint = badgeTint,
                    containerColor = badgeBg,
                    size = 40.dp,
                )
            }

            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                if (transaction.note.isNotBlank()) {
                    Text(
                        text = transaction.note,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    transaction.transactionCode?.let { code ->
                        Text(
                            text = code,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }
                    if (showDate) {
                        Text(
                            text = formatDisplayDate(transaction.date),
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    transaction.wallet?.name?.let { walletName ->
                        Text(
                            text = if (showDate || !transaction.transactionCode.isNullOrBlank()) "• $walletName" else walletName,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    transaction.event?.name?.let { eventName ->
                        Surface(
                            shape = RoundedCornerShape(6.dp),
                            color = MaterialTheme.colorScheme.surfaceVariant,
                        ) {
                            Text(
                                text = eventName,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                }
            }

            Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    text = "${if (isIncome) "+" else "−"}${formatMoney(transaction.amount)}",
                    style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = "tnum"),
                    color = badgeTint,
                )
                transaction.balanceAfter?.let { bal ->
                    Text(
                        text = "Số dư: ${formatMoney(bal)}",
                        style = MaterialTheme.typography.labelSmall.copy(fontFeatureSettings = "tnum"),
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            if (!selectionMode && onDelete != null) {
                IconButton(onClick = onDelete, modifier = Modifier.size(30.dp)) {
                    Icon(
                        Icons.Rounded.DeleteOutline,
                        contentDescription = "Xóa",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(18.dp),
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TransactionFormSheet(
    editing: Transaction?,
    presetEventId: Long? = null,
    wallets: List<Wallet>,
    categoryTree: List<CategoryNode>,
    events: List<Event>,
    mutating: Boolean,
    onQuickCategory: suspend (String) -> Long,
    onCheckBudgetOverrun: suspend (categoryId: Long, amount: Long, date: String, editing: Transaction?) -> String?,
    onSave: (
        editingId: Long?,
        walletId: Long,
        categoryId: Long,
        eventId: Long?,
        amount: Long,
        date: String,
        note: String,
        onComplete: () -> Unit,
    ) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    var date by remember { mutableStateOf(editing?.date?.take(10) ?: LocalDate.now().toString()) }
    var amountText by remember { mutableStateOf(editing?.amount?.toLong()?.toString() ?: "") }
    var note by remember { mutableStateOf(editing?.note ?: "") }
    var selectedWalletId by remember { mutableStateOf(editing?.walletId ?: wallets.firstOrNull()?.id) }
    var selectedCategoryId by remember { mutableStateOf(editing?.categoryId) }
    var selectedEventId by remember { mutableStateOf(editing?.eventId ?: presetEventId) }
    var categoryTypeFilter by remember {
        mutableStateOf(
            categoryTree.firstOrNull { it.category.id == editing?.categoryId }?.category?.type ?: "expense"
        )
    }

    var showDatePicker by remember { mutableStateOf(false) }
    var showCategoryPicker by remember { mutableStateOf(false) }
    var formError by remember { mutableStateOf<String?>(null) }
    var budgetWarning by remember { mutableStateOf<String?>(null) }
    var pendingPayload by remember { mutableStateOf<(() -> Unit)?>(null) }
    var scanningReceipt by remember { mutableStateOf(false) }
    var receiptError by remember { mutableStateOf<String?>(null) }
    var pendingReceiptUri by remember { mutableStateOf<Uri?>(null) }
    var receiptItems by remember { mutableStateOf<List<ReceiptLineItem>>(emptyList()) }
    var showReceiptItemPrompt by remember { mutableStateOf(false) }
    var receiptItemAwaitingSave by remember { mutableStateOf(false) }
    var receiptItemTotal by remember { mutableStateOf(0) }
    var quick by remember { mutableStateOf("") }
    var quickIsVoice by remember { mutableStateOf(false) }
    var voiceError by remember { mutableStateOf<String?>(null) }

    fun analyzeReceipt(uri: Uri?) {
        if (uri == null) return
        scanningReceipt = true
        receiptError = null
        val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        try {
            recognizer.process(InputImage.fromFilePath(context, uri))
                .addOnSuccessListener { result ->
                    val fields = parseReceiptText(result.text)
                    fields.date?.let { date = it }
                    if (fields.items.size > 1) {
                        fields.merchant?.let { note = it }
                        receiptItems = fields.items
                        receiptItemTotal = fields.items.size
                        showReceiptItemPrompt = true
                    } else if (fields.amount != null) {
                        amountText = fields.amount.toString()
                        fields.merchant?.let { note = it }
                        formError = null
                    } else {
                        receiptError = "Chưa nhận ra số tiền. Em kiểm tra ảnh rồi nhập số tiền giúp nhé."
                    }
                    scanningReceipt = false
                    recognizer.close()
                }
                .addOnFailureListener {
                    receiptError = "Không đọc được ảnh hóa đơn. Thử chụp rõ và đủ sáng hơn nhé."
                    scanningReceipt = false
                    recognizer.close()
                }
        } catch (_: Exception) {
            receiptError = "Không mở được ảnh hóa đơn."
            scanningReceipt = false
            recognizer.close()
        }
    }

    val receiptPhotoLauncher = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { saved ->
        analyzeReceipt(if (saved) pendingReceiptUri else null)
    }
    val receiptGalleryLauncher = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        analyzeReceipt(uri)
    }
    val voiceInputLauncher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val recognized = result.data
                ?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
                ?.firstOrNull()
                .orEmpty()
            if (recognized.isNotBlank()) {
                quick = recognized
                quickIsVoice = true
                voiceError = null
            } else {
                voiceError = "Chưa nghe rõ nội dung. Anh thử nói lại nhé."
            }
        }
    }

    val selectedWallet = wallets.firstOrNull { it.id == selectedWalletId }
    val selectedCategory = categoryTree.firstOrNull { it.category.id == selectedCategoryId }?.category
    val availableEvents = remember(events) { events.filter { !it.isCompleted } }
    val selectedEvent = events.firstOrNull { it.id == selectedEventId }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surface,
        shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(
                if (editing == null) "Thêm giao dịch" else "Sửa giao dịch",
                style = MaterialTheme.typography.headlineSmall,
            )

            if (!formError.isNullOrBlank()) {
                Text(formError!!, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
            }

            if (editing == null) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(
                        onClick = {
                            val directory = File(context.cacheDir, "receipts").apply { mkdirs() }
                            val image = File.createTempFile("receipt_", ".jpg", directory)
                            pendingReceiptUri = FileProvider.getUriForFile(
                                context,
                                "${context.packageName}.fileprovider",
                                image,
                            )
                            pendingReceiptUri?.let { uri -> receiptPhotoLauncher.launch(uri) }
                        },
                        enabled = !scanningReceipt,
                        modifier = Modifier.weight(1f),
                    ) {
                        Icon(Icons.Rounded.CameraAlt, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Chụp hóa đơn")
                    }
                    OutlinedButton(
                        onClick = { receiptGalleryLauncher.launch("image/*") },
                        enabled = !scanningReceipt,
                        modifier = Modifier.weight(1f),
                    ) { Text("Chọn ảnh") }
                }
                if (scanningReceipt) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                        Text("Đang đọc hóa đơn…", style = MaterialTheme.typography.bodySmall)
                    }
                }
                receiptError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                var creating by remember { mutableStateOf(false) }
                val parsed = remember(quick, quickIsVoice, categoryTree, wallets) {
                    val items = categoryTree.map { it.category }
                    if (quickIsVoice) spokenExpense(quick, items, wallets)
                    else com.example.wallet.core.quickExpense(quick, items, wallets)
                }
                OutlinedTextField(quick, { if (it.length <= 255) { quick = it; quickIsVoice = false } }, Modifier.fillMaxWidth(),
                    enabled = !creating, singleLine = true, label = { Text("Nhập nhanh · 50k cafe") })
                IconButton(
                    enabled = !creating,
                    onClick = {
                        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "vi-VN")
                            putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "vi-VN")
                            putExtra(RecognizerIntent.EXTRA_PROMPT, "Nói giao dịch, ví dụ: ăn trưa ba mươi nghìn")
                            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                        }
                        runCatching { voiceInputLauncher.launch(intent) }
                            .onFailure { voiceError = "Thiết bị chưa có dịch vụ nhận diện giọng nói." }
                    },
                ) {
                    Icon(Icons.Rounded.Mic, contentDescription = "Nhập giao dịch bằng giọng nói")
                }
                voiceError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                if (parsed != null) {
                    fun applyExpense(id: Long?) {
                        date = LocalDate.now().toString()
                        amountText = parsed.amount.toString()
                        note = parsed.note
                        categoryTypeFilter = parsed.type
                        selectedCategoryId = id
                        parsed.wallet?.let { selectedWalletId = it.id }
                        quick = ""
                        quickIsVoice = false
                        formError = if (id == null) "Hãy chọn danh mục ${if (parsed.type == "income") "thu" else "chi"}." else null
                    }
                    Text(buildList {
                        add(formatMoney(parsed.amount))
                        add(parsed.category?.name ?: "Chưa chọn danh mục")
                        parsed.wallet?.let { add("Ví: ${it.name}") }
                    }.joinToString(" · "))
                    OutlinedButton(enabled = !creating, onClick = { applyExpense(parsed.category?.id) }) { Text("Điền vào mẫu") }
                    val suggestion = parsed.suggestion
                    if (parsed.category == null && suggestion != null) {
                        TextButton(enabled = !creating, onClick = {
                            creating = true
                            scope.launch {
                                try {
                                    applyExpense(onQuickCategory(suggestion))
                                } catch (e: Exception) {
                                    formError = e.message
                                } finally {
                                    creating = false
                                }
                            }
                        }) { Text("Tạo “$suggestion” và điền") }
                    }
                } else if (quick.isNotBlank()) Text("Nhập số tiền rồi đến nội dung, ví dụ 50k cafe.")
            }

            // Date selector
            OutlinedButton(
                onClick = { showDatePicker = true },
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, WalletThemeTokens.colors.border),
                modifier = Modifier.fillMaxWidth().height(50.dp),
            ) {
                Icon(Icons.Rounded.CalendarToday, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(10.dp))
                Text("Ngày: ${formatDisplayDate(date)}", modifier = Modifier.weight(1f))
            }

            MoneyCalculatorField(
                value = amountText,
                onValueChange = { amountText = it },
                label = "Số tiền",
            )

            OutlinedTextField(
                value = note,
                onValueChange = { note = it },
                label = { Text("Ghi chú") },
                placeholder = { Text("Ví dụ: Ăn trưa, Tiền điện...") },
                maxLines = 2,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = WalletThemeTokens.colors.border),
                modifier = Modifier.fillMaxWidth(),
            )

            // Wallet selector chips
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Ví", style = MaterialTheme.typography.labelLarge)
                if (wallets.isEmpty()) {
                    Text(
                        "Chưa có ví nào. Hãy tạo ví trước.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.error,
                    )
                } else {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(wallets, key = { it.id }) { w ->
                            val isSelected = w.id == selectedWalletId
                            FilterChip(
                                selected = isSelected,
                                onClick = { selectedWalletId = w.id },
                                leadingIcon = { WalletIconBadge(w.icon, size = 22.dp) },
                                label = { Text(w.name) },
                                shape = RoundedCornerShape(12.dp),
                            )
                        }
                    }
                }
            }

            // Category picker button
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Danh mục", style = MaterialTheme.typography.labelLarge)
                OutlinedButton(
                    onClick = { showCategoryPicker = true },
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, WalletThemeTokens.colors.border),
                    modifier = Modifier.fillMaxWidth().height(50.dp),
                ) {
                    if (selectedCategory != null) {
                        Icon(CategoryIcons.resolve(selectedCategory.icon), contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(10.dp))
                        Text(selectedCategory.name, modifier = Modifier.weight(1f))
                        Text(
                            if (selectedCategory.type == "income") "Thu" else "Chi",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    } else {
                        Text(
                            "Chọn danh mục",
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
            }

            // Event optional chips
            if (availableEvents.isNotEmpty() || selectedEvent != null) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Sự kiện (không bắt buộc)", style = MaterialTheme.typography.labelLarge)
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        item {
                            FilterChip(
                                selected = selectedEventId == null,
                                onClick = { selectedEventId = null },
                                label = { Text("Không chọn") },
                                shape = RoundedCornerShape(12.dp),
                            )
                        }
                        items(availableEvents, key = { it.id }) { ev ->
                            FilterChip(
                                selected = selectedEventId == ev.id,
                                onClick = { selectedEventId = ev.id },
                                label = { Text(ev.name) },
                                shape = RoundedCornerShape(12.dp),
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(4.dp))

            Button(
                onClick = {
                    val eval = evaluateMoneyExpression(amountText)
                    val wId = selectedWallet?.id
                    val cId = selectedCategory?.id
                    val trimmedNote = note.trim()
                    when {
                        eval == null || eval <= 0L -> formError = "Số tiền phải lớn hơn 0."
                        trimmedNote.isEmpty() -> formError = "Vui lòng nhập ghi chú."
                        wId == null -> formError = "Vui lòng chọn ví."
                        cId == null -> formError = "Vui lòng chọn danh mục."
                        else -> {
                            formError = null
                            val doSave = {
                                onSave(editing?.id, wId, cId, selectedEventId, eval, date, trimmedNote) {
                                    if (receiptItemAwaitingSave) {
                                        receiptItemAwaitingSave = false
                                        receiptItems = receiptItems.drop(1)
                                        showReceiptItemPrompt = receiptItems.isNotEmpty()
                                        if (receiptItems.isEmpty()) onDismiss()
                                    } else {
                                        onDismiss()
                                    }
                                }
                            }
                            scope.launch {
                                val warning = onCheckBudgetOverrun(cId, eval, date, editing)
                                if (warning != null) {
                                    budgetWarning = warning
                                    pendingPayload = doSave
                                } else {
                                    doSave()
                                }
                            }
                        }
                    }
                },
                enabled = !mutating,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth().height(50.dp),
            ) {
                if (mutating) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(20.dp),
                        strokeWidth = 2.dp,
                        color = MaterialTheme.colorScheme.onPrimary,
                    )
                } else {
                    Text(if (editing == null) "Lưu giao dịch" else "Cập nhật giao dịch", fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }

    if (showReceiptItemPrompt && receiptItems.isNotEmpty()) {
        val item = receiptItems.first()
        val currentNumber = receiptItemTotal - receiptItems.size + 1
        AlertDialog(
            onDismissRequest = {
                showReceiptItemPrompt = false
                receiptItems = emptyList()
            },
            title = { Text("Thêm khoản $currentNumber/$receiptItemTotal?") },
            text = { Text("${item.description}\n${formatMoney(item.amount)}") },
            confirmButton = {
                TextButton(onClick = {
                    amountText = item.amount.toString()
                    note = item.description
                    categoryTypeFilter = "expense"
                    receiptItemAwaitingSave = true
                    showReceiptItemPrompt = false
                    receiptError = null
                }) { Text("Điền khoản này") }
            },
            dismissButton = {
                Row {
                    TextButton(onClick = {
                        receiptItems = receiptItems.drop(1)
                        showReceiptItemPrompt = receiptItems.isNotEmpty()
                    }) { Text("Bỏ qua") }
                    TextButton(onClick = {
                        showReceiptItemPrompt = false
                        receiptItems = emptyList()
                    }) { Text("Dừng") }
                }
            },
        )
    }

    if (showDatePicker) {
        IsoDatePickerDialog(
            initialDate = date,
            onDateSelected = {
                date = it
                showDatePicker = false
            },
            onDismiss = { showDatePicker = false },
        )
    }

    if (showCategoryPicker) {
        CategoryPickerDialog(
            categoryTree = categoryTree,
            selectedCategoryId = selectedCategoryId,
            initialType = categoryTypeFilter,
            onSelect = { cat ->
                selectedCategoryId = cat.id
                categoryTypeFilter = cat.type
                showCategoryPicker = false
            },
            onDismiss = { showCategoryPicker = false },
        )
    }

    budgetWarning?.let { warningMsg ->
        ConfirmActionDialog(
            title = "Khoản chi vượt ngân sách",
            message = warningMsg,
            confirmLabel = "Vẫn lưu",
            destructive = true,
            onConfirm = {
                pendingPayload?.invoke()
                pendingPayload = null
            },
            onDismiss = {
                budgetWarning = null
                pendingPayload = null
            },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TransferFormSheet(
    editing: Transaction?,
    wallets: List<Wallet>,
    mutating: Boolean,
    onSave: (
        editingId: Long?,
        fromWalletId: Long,
        toWalletId: Long,
        amount: Long,
        date: String,
        note: String,
    ) -> Unit,
    onDismiss: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val initialFrom = if (editing != null) {
        if (editing.transferDirection == "out") editing.walletId else editing.relatedWalletId
    } else wallets.firstOrNull()?.id

    val initialTo = if (editing != null) {
        if (editing.transferDirection == "out") editing.relatedWalletId else editing.walletId
    } else wallets.getOrNull(1)?.id

    var date by remember { mutableStateOf(editing?.date?.take(10) ?: LocalDate.now().toString()) }
    var amountText by remember { mutableStateOf(editing?.amount?.toLong()?.toString() ?: "") }
    var fromWalletId by remember { mutableStateOf(initialFrom) }
    var toWalletId by remember { mutableStateOf(initialTo) }
    var note by remember { mutableStateOf(editing?.note ?: "") }
    var showDatePicker by remember { mutableStateOf(false) }
    var formError by remember { mutableStateOf<String?>(null) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surface,
        shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(
                if (editing == null) "Chuyển tiền giữa ví" else "Sửa chuyển tiền",
                style = MaterialTheme.typography.headlineSmall,
            )

            if (!formError.isNullOrBlank()) {
                Text(formError!!, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
            }

            OutlinedButton(
                onClick = { showDatePicker = true },
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, WalletThemeTokens.colors.border),
                modifier = Modifier.fillMaxWidth().height(50.dp),
            ) {
                Icon(Icons.Rounded.CalendarToday, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(10.dp))
                Text("Ngày: ${formatDisplayDate(date)}", modifier = Modifier.weight(1f))
            }

            MoneyCalculatorField(
                value = amountText,
                onValueChange = { amountText = it },
                label = "Số tiền chuyển",
            )

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Từ ví nguồn", style = MaterialTheme.typography.labelLarge)
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(wallets, key = { it.id }) { w ->
                        FilterChip(
                            selected = w.id == fromWalletId,
                            onClick = { fromWalletId = w.id },
                            leadingIcon = { WalletIconBadge(w.icon, size = 22.dp) },
                            label = { Text(w.name) },
                            shape = RoundedCornerShape(12.dp),
                        )
                    }
                }
            }

            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Icon(
                    Icons.AutoMirrored.Rounded.ArrowForward,
                    contentDescription = null,
                    tint = WalletThemeTokens.colors.transfer,
                    modifier = Modifier.size(18.dp),
                )
                Text("Đến ví nhận", style = MaterialTheme.typography.labelLarge)
            }

            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(wallets, key = { it.id }) { w ->
                    FilterChip(
                        selected = w.id == toWalletId,
                        onClick = { toWalletId = w.id },
                        leadingIcon = { WalletIconBadge(w.icon, size = 22.dp) },
                        label = { Text(w.name) },
                        shape = RoundedCornerShape(12.dp),
                    )
                }
            }

            OutlinedTextField(
                value = note,
                onValueChange = { note = it },
                label = { Text("Ghi chú (không bắt buộc)") },
                maxLines = 2,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = WalletThemeTokens.colors.border),
                modifier = Modifier.fillMaxWidth(),
            )

            Button(
                onClick = {
                    val eval = evaluateMoneyExpression(amountText)
                    when {
                        eval == null || eval <= 0L -> formError = "Số tiền phải lớn hơn 0."
                        fromWalletId == null -> formError = "Vui lòng chọn ví nguồn."
                        toWalletId == null -> formError = "Vui lòng chọn ví nhận."
                        fromWalletId == toWalletId -> formError = "Ví nhận phải khác ví nguồn."
                        else -> {
                            formError = null
                            onSave(editing?.id, fromWalletId!!, toWalletId!!, eval, date, note.trim())
                        }
                    }
                },
                enabled = !mutating,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth().height(50.dp),
            ) {
                if (mutating) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(20.dp),
                        strokeWidth = 2.dp,
                        color = MaterialTheme.colorScheme.onPrimary,
                    )
                } else {
                    Text(if (editing == null) "Chuyển tiền" else "Cập nhật chuyển tiền", fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }

    if (showDatePicker) {
        IsoDatePickerDialog(
            initialDate = date,
            onDateSelected = {
                date = it
                showDatePicker = false
            },
            onDismiss = { showDatePicker = false },
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun IsoDatePickerDialog(
    initialDate: String,
    onDateSelected: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    val initialMillis = remember(initialDate) {
        runCatching {
            LocalDate.parse(initialDate.take(10)).atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli()
        }.getOrElse { Instant.now().toEpochMilli() }
    }
    val state = rememberDatePickerState(initialSelectedDateMillis = initialMillis)

    DatePickerDialog(
        onDismissRequest = onDismiss,
        confirmButton = {
            TextButton(onClick = {
                val millis = state.selectedDateMillis ?: initialMillis
                val picked = Instant.ofEpochMilli(millis).atZone(ZoneOffset.UTC).toLocalDate().toString()
                onDateSelected(picked)
            }) {
                Text("Chọn")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Hủy") }
        },
    ) {
        DatePicker(state = state)
    }
}

@Composable
private fun CategoryPickerDialog(
    categoryTree: List<CategoryNode>,
    selectedCategoryId: Long?,
    initialType: String,
    onSelect: (com.example.wallet.data.model.Category) -> Unit,
    onDismiss: () -> Unit,
) {
    var search by remember { mutableStateOf("") }
    var typeFilter by remember { mutableStateOf(initialType) }

    val filtered = remember(categoryTree, search, typeFilter) {
        val q = normalizeVietnamese(search.trim())
        categoryTree.filter { node ->
            val matchesType = typeFilter == "all" || node.category.type == typeFilter
            val matchesSearch = q.isEmpty() || normalizeVietnamese(node.category.name).contains(q)
            matchesType && matchesSearch
        }
    }

    androidx.compose.material3.AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Chọn danh mục", style = MaterialTheme.typography.titleLarge) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = typeFilter == "expense",
                        onClick = { typeFilter = "expense" },
                        label = { Text("Chi tiêu") },
                    )
                    FilterChip(
                        selected = typeFilter == "income",
                        onClick = { typeFilter = "income" },
                        label = { Text("Thu nhập") },
                    )
                    FilterChip(
                        selected = typeFilter == "all",
                        onClick = { typeFilter = "all" },
                        label = { Text("Tất cả") },
                    )
                }
                OutlinedTextField(
                    value = search,
                    onValueChange = { search = it },
                    placeholder = { Text("Tìm danh mục...") },
                    leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                LazyColumn(modifier = Modifier.heightIn(max = 320.dp)) {
                    items(filtered, key = { it.category.id }) { node ->
                        val isSelected = node.category.id == selectedCategoryId
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onSelect(node.category) }
                                .padding(
                                    start = (6 + node.depth * 14).dp,
                                    end = 8.dp,
                                    top = 10.dp,
                                    bottom = 10.dp,
                                ),
                        ) {
                            if (node.depth > 0) {
                                Icon(
                                    Icons.Rounded.SubdirectoryArrowRight,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(16.dp),
                                )
                                Spacer(Modifier.width(4.dp))
                            }
                            Icon(
                                CategoryIcons.resolve(node.category.icon),
                                contentDescription = null,
                                tint = if (node.category.type == "income") WalletThemeTokens.colors.income else WalletThemeTokens.colors.expense,
                                modifier = Modifier.size(20.dp),
                            )
                            Spacer(Modifier.width(10.dp))
                            Text(
                                node.category.name,
                                style = MaterialTheme.typography.bodyLarge,
                                modifier = Modifier.weight(1f),
                            )
                            if (isSelected) {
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
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("Đóng") }
        },
        shape = RoundedCornerShape(22.dp),
    )
}
