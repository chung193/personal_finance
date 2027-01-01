package com.example.wallet.ui.screens.events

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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarToday
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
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
import androidx.compose.material3.Switch
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.wallet.core.formatDisplayDate
import com.example.wallet.data.model.Event
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.EmptyStateView
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.screens.transactions.IsoDatePickerDialog
import com.example.wallet.ui.theme.WalletThemeTokens
import java.time.LocalDate

@Composable
fun EventsScreen(
    state: WalletUiState,
    onBack: () -> Unit,
    onOpenEvent: (Long) -> Unit,
    onSaveEvent: (
        editingId: Long?,
        name: String,
        description: String?,
        startDate: String?,
        endDate: String?,
        isCompleted: Boolean,
        onComplete: () -> Unit,
    ) -> Unit,
    onDeleteEvent: (Long) -> Unit,
) {
    var statusFilter by remember { mutableStateOf("all") } // "all", "active", "completed"
    var showFormSheet by remember { mutableStateOf(false) }
    var editingEvent by remember { mutableStateOf<Event?>(null) }
    var pendingDeleteEvent by remember { mutableStateOf<Event?>(null) }

    val filteredEvents = remember(state.events, statusFilter) {
        when (statusFilter) {
            "active" -> state.events.filter { !it.isCompleted }
            "completed" -> state.events.filter { it.isCompleted }
            else -> state.events
        }
    }

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Sự kiện",
            subtitle = "${state.events.size} sự kiện & chiến dịch",
            onBack = onBack,
            actions = {
                IconButton(
                    onClick = {
                        editingEvent = null
                        showFormSheet = true
                    },
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = tr("Tạo sự kiện"))
                }
            },
        )

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            FilterChip(
                selected = statusFilter == "all",
                onClick = { statusFilter = "all" },
                label = { Text("Tất cả (${state.events.size})") },
            )
            FilterChip(
                selected = statusFilter == "active",
                onClick = { statusFilter = "active" },
                label = { Text("Đang diễn ra") },
            )
            FilterChip(
                selected = statusFilter == "completed",
                onClick = { statusFilter = "completed" },
                label = { Text("Hoàn thành") },
            )
        }

        Spacer(Modifier.height(10.dp))

        if (filteredEvents.isEmpty()) {
            Box(Modifier.padding(20.dp)) {
                EmptyStateView(
                    title = "Chưa có sự kiện nào",
                    subtitle = "Nhóm các khoản chi cho chuyến đi, tiệc, hoặc dự án riêng để theo dõi dễ dàng.",
                    icon = Icons.Rounded.Event,
                    actionLabel = "Tạo sự kiện",
                    onAction = {
                        editingEvent = null
                        showFormSheet = true
                    },
                )
            }
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 88.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(filteredEvents, key = { it.id }) { event ->
                    EventRowCard(
                        event = event,
                        onClick = { onOpenEvent(event.id) },
                        onEdit = {
                            editingEvent = event
                            showFormSheet = true
                        },
                        onDelete = { pendingDeleteEvent = event },
                    )
                }
            }
        }
    }

    if (showFormSheet) {
        EventFormSheet(
            editing = editingEvent,
            busy = state.mutating,
            onSave = { name, desc, start, end, completed ->
                onSaveEvent(editingEvent?.id, name, desc, start, end, completed) {
                    showFormSheet = false
                }
            },
            onDismiss = { showFormSheet = false },
        )
    }

    pendingDeleteEvent?.let { ev ->
        ConfirmActionDialog(
            title = "Xóa sự kiện \"${ev.name}\"?",
            message = "Sự kiện sẽ bị xóa. Các giao dịch thuộc sự kiện vẫn được giữ lại.",
            confirmLabel = "Xóa",
            destructive = true,
            onConfirm = {
                onDeleteEvent(ev.id)
                pendingDeleteEvent = null
            },
            onDismiss = { pendingDeleteEvent = null },
        )
    }
}

@Composable
private fun EventRowCard(
    event: Event,
    onClick: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    val badgeBg = if (event.isCompleted) MaterialTheme.colorScheme.surfaceVariant else semantic.incomeSoft
    val badgeFg = if (event.isCompleted) MaterialTheme.colorScheme.onSurfaceVariant else semantic.income

    MinimalCard(onClick = onClick) {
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
                        event.name,
                        style = MaterialTheme.typography.titleMedium,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f, fill = false),
                    )
                    Surface(shape = RoundedCornerShape(8.dp), color = badgeBg) {
                        Text(
                            if (event.isCompleted) "Hoàn thành" else "Đang diễn ra",
                            style = MaterialTheme.typography.labelSmall,
                            color = badgeFg,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                        )
                    }
                }
                if (!event.description.isNullOrBlank()) {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        event.description,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                Spacer(Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    val dateLabel = buildString {
                        if (!event.startDate.isNullOrBlank()) append(formatDisplayDate(event.startDate))
                        if (!event.endDate.isNullOrBlank()) {
                            if (isNotEmpty()) append(" → ")
                            append(formatDisplayDate(event.endDate))
                        }
                    }.ifBlank { "Không giới hạn thời gian" }
                    Text(
                        dateLabel,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Text(
                        "• ${event.transactionsCount} giao dịch",
                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Medium),
                        color = MaterialTheme.colorScheme.primary,
                    )
                }
            }

            Row {
                IconButton(onClick = onEdit, modifier = Modifier.size(36.dp)) {
                    Icon(
                        Icons.Rounded.Edit,
                        contentDescription = tr("Sửa"),
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(19.dp),
                    )
                }
                IconButton(onClick = onDelete, modifier = Modifier.size(36.dp)) {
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

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EventFormSheet(
    editing: Event?,
    busy: Boolean,
    onSave: (
        name: String,
        description: String?,
        startDate: String?,
        endDate: String?,
        isCompleted: Boolean,
    ) -> Unit,
    onDismiss: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var name by remember(editing) { mutableStateOf(editing?.name.orEmpty()) }
    var description by remember(editing) { mutableStateOf(editing?.description.orEmpty()) }
    var startDate by remember(editing) {
        mutableStateOf(editing?.startDate?.take(10) ?: LocalDate.now().toString())
    }
    var endDate by remember(editing) { mutableStateOf(editing?.endDate?.take(10).orEmpty()) }
    var isCompleted by remember(editing) { mutableStateOf(editing?.isCompleted ?: false) }
    var pickStartDate by remember { mutableStateOf(false) }
    var pickEndDate by remember { mutableStateOf(false) }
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
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(
                if (editing == null) "Tạo sự kiện" else "Chỉnh sửa sự kiện",
                style = MaterialTheme.typography.titleLarge,
            )

            OutlinedTextField(
                value = name,
                onValueChange = {
                    name = it
                    errorMsg = null
                },
                label = { Text("Tên sự kiện") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = semantic.border,
                ),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = description,
                onValueChange = { description = it },
                label = { Text("Mô tả (không bắt buộc)") },
                minLines = 2,
                maxLines = 3,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = semantic.border,
                ),
                modifier = Modifier.fillMaxWidth(),
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                OutlinedButton(
                    onClick = { pickStartDate = true },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(Icons.Rounded.CalendarToday, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(
                        if (startDate.isBlank()) "Ngày bắt đầu" else formatDisplayDate(startDate),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }

                OutlinedButton(
                    onClick = { pickEndDate = true },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(Icons.Rounded.CalendarToday, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(
                        if (endDate.isBlank()) "Ngày kết thúc" else formatDisplayDate(endDate),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    if (endDate.isNotBlank()) {
                        Spacer(Modifier.width(4.dp))
                        IconButton(
                            onClick = { endDate = "" },
                            modifier = Modifier.size(20.dp),
                        ) {
                            Icon(Icons.Rounded.Close, contentDescription = tr("Xóa ngày kết thúc"), modifier = Modifier.size(14.dp))
                        }
                    }
                }
            }

            MinimalCard(contentPadding = 12.dp) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Đánh dấu hoàn thành", style = MaterialTheme.typography.titleSmall)
                        Text(
                            "Chuyển trạng thái sự kiện sang đã kết thúc",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Switch(checked = isCompleted, onCheckedChange = { isCompleted = it })
                }
            }

            if (errorMsg != null) {
                Text(errorMsg!!, style = MaterialTheme.typography.bodySmall, color = semantic.expense)
            }

            Button(
                onClick = {
                    if (name.isBlank()) {
                        errorMsg = "Vui lòng nhập tên sự kiện."
                        return@Button
                    }
                    if (startDate.isNotBlank() && endDate.isNotBlank() && endDate < startDate) {
                        errorMsg = "Ngày kết thúc phải sau ngày bắt đầu."
                        return@Button
                    }
                    onSave(
                        name.trim(),
                        description.trim().ifBlank { null },
                        startDate.ifBlank { null },
                        endDate.ifBlank { null },
                        isCompleted,
                    )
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
                    Text(if (editing == null) "Tạo sự kiện" else "Lưu thay đổi")
                }
            }
        }
    }

    if (pickStartDate) {
        IsoDatePickerDialog(
            initialDate = startDate.ifBlank { LocalDate.now().toString() },
            onDateSelected = {
                startDate = it
                pickStartDate = false
            },
            onDismiss = { pickStartDate = false },
        )
    }

    if (pickEndDate) {
        IsoDatePickerDialog(
            initialDate = endDate.ifBlank { startDate.ifBlank { LocalDate.now().toString() } },
            onDateSelected = {
                endDate = it
                pickEndDate = false
            },
            onDismiss = { pickEndDate = false },
        )
    }
}
