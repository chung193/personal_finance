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
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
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
import com.example.wallet.ui.components.CategoryGlyph
import com.example.wallet.core.evaluateMoneyExpression
import com.example.wallet.core.formatDisplayDate
import com.example.wallet.core.formatMoney
import com.example.wallet.core.normalizeVietnamese
import com.example.wallet.data.model.AutoFillDraft
import com.example.wallet.data.model.Category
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
import com.example.wallet.core.ReceiptFields
import com.example.wallet.core.quickHints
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
        borderColor = when {
            selected -> MaterialTheme.colorScheme.primary
            transaction.pendingSync -> MaterialTheme.colorScheme.primary.copy(alpha = 0.35f)
            else -> semantic.border
        },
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
                    androidx.compose.material3.Text(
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
                    if (transaction.pendingSync) {
                        Surface(
                            shape = RoundedCornerShape(6.dp),
                            color = semantic.primarySoft,
                        ) {
                            Text(
                                text = "Chờ đồng bộ",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                            )
                        }
                    }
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
                        contentDescription = tr("Xóa"),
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
    autoFill: AutoFillDraft? = null,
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

    val suggestedWallet = remember(autoFill?.id, wallets) {
        autoFill?.let { suggestWalletForDraft(it, wallets) }
    }
    val suggestedCategory = remember(autoFill?.id, categoryTree) {
        autoFill?.let { suggestCategoryForDraft(it, categoryTree) }
    }
    val formKey = autoFill?.id ?: editing?.id

    var date by remember(formKey) {
        mutableStateOf(
            editing?.date?.take(10)
                ?: autoFill?.date?.take(10)?.takeIf { it.length == 10 }
                ?: LocalDate.now().toString()
        )
    }
    var amountText by remember(formKey) {
        mutableStateOf(editing?.amount?.toLong()?.toString() ?: autoFill?.amount?.toString() ?: "")
    }
    var note by remember(formKey) { mutableStateOf(editing?.note ?: autoFill?.note ?: "") }
    var selectedWalletId by remember(formKey) {
        mutableStateOf(editing?.walletId ?: suggestedWallet?.id ?: wallets.firstOrNull()?.id)
    }
    var selectedCategoryId by remember(formKey) {
        mutableStateOf(editing?.categoryId ?: suggestedCategory?.id)
    }
    var selectedEventId by remember(formKey) { mutableStateOf(editing?.eventId ?: presetEventId) }
    var categoryTypeFilter by remember(formKey) {
        mutableStateOf(
            categoryTree.firstOrNull { it.category.id == editing?.categoryId }?.category?.type
                ?: suggestedCategory?.type
                ?: autoFill?.type
                ?: "expense"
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
    var pendingReceipt by remember { mutableStateOf<ReceiptFields?>(null) }
    fun receiptCategory(text: String) = quickHints(text, categoryTree.map { it.category }, emptyList()).matches.singleOrNull()
    fun fillItem(item: ReceiptLineItem) {
        amountText = item.amount.toString()
        note = item.description
        selectedCategoryId = receiptCategory(note)?.id
        categoryTypeFilter = "expense"
        formError = null
    }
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
                    // ML Kit can return the description and price columns in separate blocks.
                    val boxes = result.textBlocks.flatMap { it.lines }.mapNotNull { line ->
                        line.boundingBox?.let { it to line.text }
                    }.sortedBy { it.first.centerY() }
                    val rows = mutableListOf<MutableList<Pair<android.graphics.Rect, String>>>()
                    for (box in boxes) {
                        val previous = rows.lastOrNull()?.first()?.first
                        if (previous == null || box.first.centerY() - previous.centerY() > previous.height() / 2) {
                            rows.add(mutableListOf())
                        }
                        rows.last().add(box)
                    }
                    val fields = parseReceiptText(rows.joinToString("\n") { row ->
                        row.sortedBy { it.first.left }.joinToString(" ") { it.second }
                    }.ifBlank { result.text })
                    if (fields.amount != null || fields.items.isNotEmpty()) {
                        pendingReceipt = fields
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

            if (autoFill != null && editing == null) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = WalletThemeTokens.colors.primarySoft,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Text(
                            text = "Điền sẵn từ thông báo ${autoFill.appName}",
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.primary,
                        )
                        Text(
                            text = "${formatMoney(autoFill.amount)} · ${if (autoFill.type == "income") "Khoản thu" else "Khoản chi"} · Kiểm tra lại ví và danh mục trước khi lưu.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }

            if (!formError.isNullOrBlank()) {
                Text(formError!!, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
            }

            if (receiptItemAwaitingSave) {
                Text("Khoản ${receiptItemTotal - receiptItems.size + 1}/$receiptItemTotal · Kiểm tra danh mục và ví trước khi lưu.")
            } else if (editing == null) {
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
                val parsed = remember(quick, quickIsVoice, categoryTree, wallets, availableEvents) {
                    val items = categoryTree.map { it.category }
                    if (quickIsVoice) spokenExpense(quick, items, wallets, availableEvents)
                    else com.example.wallet.core.quickExpense(quick, items, wallets, availableEvents)
                }
                OutlinedTextField(quick, { if (it.length <= 255) { quick = it; quickIsVoice = false } }, Modifier.fillMaxWidth(),
                    enabled = !creating, singleLine = true, label = { Text("Nhập nhanh · 50k cafe hoặc cafe 50000") })
                val hints = remember(quick, parsed, categoryTree, availableEvents) {
                    if (parsed == null && quick.isNotBlank()) com.example.wallet.core.quickHints(
                        quick, categoryTree.map { it.category }, availableEvents
                    ) else null
                }
                val suggestions = parsed?.alternatives ?: hints?.matches.orEmpty()
                if (suggestions.isNotEmpty()) Text("Gợi ý: ${suggestions.take(4).joinToString(" · ") { it.name }}")
                (parsed?.event ?: hints?.event)?.let { Text("Sự kiện: ${it.name}") }
                val voicePrompt = tr("Nói giao dịch, ví dụ: ăn trưa ba mươi nghìn")
                IconButton(
                    enabled = !creating,
                    onClick = {
                        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "vi-VN")
                            putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "vi-VN")
                            putExtra(RecognizerIntent.EXTRA_PROMPT, voicePrompt)
                            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                        }
                        runCatching { voiceInputLauncher.launch(intent) }
                            .onFailure { voiceError = "Thiết bị chưa có dịch vụ nhận diện giọng nói." }
                    },
                ) {
                    Icon(Icons.Rounded.Mic, contentDescription = tr("Nhập giao dịch bằng giọng nói"))
                }
                voiceError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                Text("Bấm micro, nói “Ăn trưa năm mươi nghìn” hoặc “Thu hai triệu lương”. Có thể đọc thêm tên sự kiện rồi tên ví ở cuối câu.", style = MaterialTheme.typography.bodySmall)
                if (parsed != null) {
                    fun applyExpense(id: Long?) {
                        date = LocalDate.now().toString()
                        amountText = parsed.amount.toString()
                        note = parsed.note
                        categoryTypeFilter = parsed.type
                        selectedCategoryId = id
                        parsed.event?.let { selectedEventId = it.id }
                        parsed.wallet?.let { selectedWalletId = it.id }
                        quick = ""
                        quickIsVoice = false
                        formError = if (id == null) {
                            if (parsed.type == "income") "Hãy chọn danh mục thu." else "Hãy chọn danh mục chi."
                        } else null
                    }
                    Text(buildList {
                        add(tr(if (parsed.type == "income") "Thu" else "Chi") + " " + formatMoney(parsed.amount))
                        add(tr(parsed.category?.name ?: "Chưa chọn danh mục"))
                        parsed.wallet?.let { add(tr("Ví: ${it.name}")) }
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
                } else if (quick.isNotBlank()) Text("Nhập số tiền và nội dung, ví dụ 50000 cafe.")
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
                        CategoryGlyph(selectedCategory.icon, modifier = Modifier.size(18.dp))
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

    pendingReceipt?.let { fields ->
        val sum = fields.items.sumOf { it.amount }
        val total = fields.amount ?: sum
        val cashWallet = wallets.singleOrNull { fields.cash && it.walletType == "cash" }
        fun acceptReceipt() {
            pendingReceipt = null
            fields.date?.let { date = it }
            cashWallet?.let { selectedWalletId = it.id }
        }
        AlertDialog(
            onDismissRequest = { pendingReceipt = null },
            title = { Text("${fields.merchant ?: "Hóa đơn"} · ${formatMoney(total)}") },
            text = {
                Column(Modifier.verticalScroll(rememberScrollState())) {
                    fields.items.forEach {
                        Text("${it.description} · ${formatMoney(it.amount)} · ${receiptCategory(it.description)?.name ?: "Chọn danh mục"}")
                    }
                    cashWallet?.let { Text("Ví gợi ý: ${it.name}") }
                    if (fields.amount == null) Text("Chưa đọc được tổng hóa đơn. Kiểm tra tổng các dòng.")
                    else if (fields.items.isNotEmpty() && sum != total) Text("Tổng các dòng ${formatMoney(sum)} khác tổng hóa đơn. Kiểm tra trước khi lưu.")
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    acceptReceipt()
                    fillItem(ReceiptLineItem(fields.merchant ?: "Hóa đơn", total))
                    if (selectedCategoryId == null) selectedCategoryId = fields.items.map { receiptCategory(it.description)?.id }.distinct().singleOrNull()
                }) { Text("Nhập chung") }
            },
            dismissButton = {
                if (fields.items.size > 1) TextButton(onClick = {
                    acceptReceipt()
                    receiptItems = fields.items
                    receiptItemTotal = fields.items.size
                    fillItem(receiptItems.first())
                    receiptItemAwaitingSave = true
                }) { Text("Tách ${fields.items.size} khoản") }
            },
        )
    }

    if (showReceiptItemPrompt && receiptItems.isNotEmpty()) {
        val item = receiptItems.first()
        val currentNumber = receiptItemTotal - receiptItems.size + 1
        AlertDialog(
            onDismissRequest = {
                onDismiss()
            },
            title = { Text("Thêm khoản $currentNumber/$receiptItemTotal?") },
            text = { Text("${item.description}\n${formatMoney(item.amount)}") },
            confirmButton = {
                TextButton(onClick = {
                    fillItem(item)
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
                        if (receiptItems.isEmpty()) onDismiss()
                    }) { Text("Bỏ qua") }
                    TextButton(onClick = {
                        onDismiss()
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
                            CategoryGlyph(
                                node.category.icon,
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

private val genericWalletTokens = setOf(
    "vi", "the", "tai", "khoan", "ngan", "hang", "bank", "wallet", "tien", "mat",
)

private val financeAliasGroups: List<List<String>> = listOf(
    listOf("momo"),
    listOf("vietcombank", "vcb"),
    listOf("bidv"),
    listOf("techcombank", "tcb"),
    listOf("vietinbank", "icb"),
    listOf("agribank"),
    listOf("mbbank", "mb bank", "mb"),
    listOf("acb"),
    listOf("vpbank"),
    listOf("tpbank"),
    listOf("sacombank"),
    listOf("vib"),
    listOf("shb"),
    listOf("hdbank"),
    listOf("msb"),
    listOf("ocb"),
    listOf("seabank"),
    listOf("eximbank"),
    listOf("lpbank"),
    listOf("zalopay", "zalo pay"),
    listOf("vnpay"),
)

private val categoryHintGroups: List<Pair<List<String>, List<String>>> = listOf(
    listOf("an uong", "food", "do an", "nha hang") to listOf(
        "an", "an uong", "cafe", "coffee", "nha hang", "quan", "tra sua", "do an",
        "food", "highlands", "starbucks", "phuc long", "kfc", "mcdonald", "grab food",
        "shopeefood", "baemin", "banh", "com", "bun", "pho", "mi", "lau", "nuoc", "uong",
    ),
    listOf("mua sam", "shopping", "mua hang") to listOf(
        "mua sam", "shopee", "lazada", "tiki", "sendo", "sieu thi", "winmart",
        "coopmart", "big c", "mua hang", "quan ao", "giay", "my pham", "dien may",
    ),
    listOf("di lai", "di chuyen", "transport", "xang", "xe") to listOf(
        "di lai", "di chuyen", "xang", "grab", "be", "taxi", "ve xe", "gui xe",
        "parking", "gojek", "hoa don xe", "cau duong", "phi",
    ),
    listOf("hoa don", "tien ich", "dien nuoc", "bill", "utility") to listOf(
        "hoa don", "tien dien", "tien nuoc", "internet", "wifi", "dien thoai",
        "cuoc", "evn", "vnpt", "fpt", "viettel", "hoadon", "truyen hinh", "rac",
    ),
    listOf("suc khoe", "y te", "health") to listOf(
        "suc khoe", "benh vien", "nha thuoc", "thuoc", "kham benh", "y te", "gym", "bao hiem",
    ),
    listOf("giai tri", "entertainment") to listOf(
        "giai tri", "phim", "cgv", "galaxy", "game", "spotify", "netflix", "youtube", "nhac",
    ),
    listOf("luong", "thu nhap", "salary", "income") to listOf(
        "luong", "salary", "tra luong", "thuong", "thu nhap", "hoa hong",
    ),
    listOf("hoan tien", "hoan lai", "refund", "cashback") to listOf(
        "hoan tien", "hoan lai", "cashback", "refund", "tien hoan",
    ),
    listOf("dau tu", "tiet kiem", "investment") to listOf(
        "dau tu", "tiet kiem", "chung khoan", "co phieu", "lai", "gui tiet kiem",
    ),
)

private fun normalizeMatchKey(value: String): String =
    normalizeVietnamese(value).replace(Regex("[^a-z0-9]+"), " ").trim()

private fun textContainsPhrase(text: String, phrase: String): Boolean {
    val p = normalizeMatchKey(phrase)
    if (p.isEmpty() || text.isEmpty()) return false
    return if (' ' in p) text.contains(p) else " $text ".contains(" $p ")
}

private fun walletMatchScore(draft: AutoFillDraft, wallet: Wallet): Int {
    val appText = normalizeMatchKey("${draft.appName} ${draft.packageName}")
    val walletText = normalizeMatchKey(wallet.name)
    if (appText.isEmpty() || walletText.isEmpty()) return 0
    var score = 0
    if (walletText.length >= 3 && textContainsPhrase(appText, walletText)) score += 8
    val appTokens = appText.split(" ").filter { it.length >= 3 }.toSet()
    val walletTokens = walletText.split(" ").filter { it.length >= 3 && it !in genericWalletTokens }
    walletTokens.forEach { token ->
        if (token in appTokens || textContainsPhrase(appText, token)) score += 4
    }
    financeAliasGroups.forEach { group ->
        val appHit = group.any { alias ->
            val normalized = normalizeMatchKey(alias)
            normalized.isNotEmpty() && textContainsPhrase(appText, normalized)
        }
        val walletHit = group.any { alias ->
            val normalized = normalizeMatchKey(alias)
            normalized.isNotEmpty() && textContainsPhrase(walletText, normalized)
        }
        if (appHit && walletHit) score += 12
    }
    return score
}

private fun suggestWalletForDraft(draft: AutoFillDraft, wallets: List<Wallet>): Wallet? {
    if (wallets.isEmpty()) return null
    val best = wallets
        .map { it to walletMatchScore(draft, it) }
        .maxByOrNull { it.second }
    if (best != null && best.second > 0) return best.first
    return wallets.firstOrNull { it.walletType == "bank" } ?: wallets.firstOrNull()
}

private fun suggestCategoryForDraft(draft: AutoFillDraft, categoryTree: List<CategoryNode>): Category? {
    val typed = categoryTree.map { it.category }.filter { it.type == draft.type }
    if (typed.isEmpty()) return null
    val haystackText = normalizeMatchKey("${draft.note} ${draft.appName} ${draft.packageName}")
    val scored = typed.map { category ->
        val categoryName = normalizeMatchKey(category.name)
        var score = 0
        if (categoryName.length >= 3 && textContainsPhrase(haystackText, categoryName)) score += 10
        categoryName.split(" ")
            .filter { it.length >= 3 && it !in genericWalletTokens }
            .forEach { token -> if (textContainsPhrase(haystackText, token)) score += 3 }
        categoryHintGroups.forEach { (names, words) ->
            val categoryMatches = names.any { name -> textContainsPhrase(categoryName, name) }
            if (categoryMatches) {
                words.forEach { word ->
                    if (textContainsPhrase(haystackText, word)) score += 5
                }
            }
        }
        category to score
    }
    val best = scored.maxByOrNull { it.second }
    return best?.takeIf { it.second > 0 }?.first ?: typed.firstOrNull()
}
