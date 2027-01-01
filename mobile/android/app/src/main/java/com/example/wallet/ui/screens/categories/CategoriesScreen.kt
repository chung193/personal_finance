package com.example.wallet.ui.screens.categories

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Category
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.SelectAll
import androidx.compose.material.icons.rounded.SubdirectoryArrowRight
import androidx.compose.material.icons.rounded.UnfoldLess
import androidx.compose.material.icons.rounded.UnfoldMore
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
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.wallet.core.CategoryIcons
import com.example.wallet.ui.components.CategoryGlyph
import com.example.wallet.ui.components.FontAwesome
import com.example.wallet.core.normalizeVietnamese
import com.example.wallet.data.analytics.FinanceAnalytics
import com.example.wallet.data.model.Category
import com.example.wallet.data.model.CategoryNode
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.CategoryIconBadge
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.EmptyStateView
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.theme.WalletThemeTokens

@Composable
fun CategoriesScreen(
    state: WalletUiState,
    onBack: () -> Unit,
    onSaveCategory: (
        editingId: Long?,
        name: String,
        type: String,
        icon: String,
        parentId: Long?,
        onComplete: () -> Unit,
    ) -> Unit,
    onDeleteCategories: (List<Long>) -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var typeFilter by remember { mutableStateOf("expense") } // "expense", "income", ""
    var searchQuery by remember { mutableStateOf("") }
    var collapsedIds by remember { mutableStateOf<Set<Long>>(emptySet()) }
    var selectionMode by remember { mutableStateOf(false) }
    var selectedIds by remember { mutableStateOf<Set<Long>>(emptySet()) }

    var showFormSheet by remember { mutableStateOf(false) }
    var editingCategory by remember { mutableStateOf<Category?>(null) }
    var pendingDeleteIds by remember { mutableStateOf<List<Long>?>(null) }

    val byId = remember(state.categories) { state.categories.associateBy { it.id } }

    val visibleNodes = remember(state.categoryTree, typeFilter, searchQuery, collapsedIds, byId) {
        val normalizedQuery = normalizeVietnamese(searchQuery)
        val filteredByType = if (typeFilter.isBlank()) state.categoryTree
        else state.categoryTree.filter { it.category.type == typeFilter }

        if (normalizedQuery.isNotBlank()) {
            filteredByType.filter { normalizeVietnamese(it.category.name).contains(normalizedQuery) }
        } else {
            filteredByType.filter { node -> isCategoryNodeVisible(node.category, byId, collapsedIds) }
        }
    }

    val allParentsInTab = remember(state.categoryTree, typeFilter) {
        state.categoryTree
            .filter { (typeFilter.isBlank() || it.category.type == typeFilter) && it.childCount > 0 }
            .map { it.category.id }
            .toSet()
    }

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Danh mục",
            subtitle = "${state.categories.size} danh mục",
            onBack = onBack,
            actions = {
                if (allParentsInTab.isNotEmpty() && searchQuery.isBlank()) {
                    val allCollapsed = allParentsInTab.all { it in collapsedIds }
                    IconButton(
                        onClick = {
                            collapsedIds = if (allCollapsed) emptySet() else allParentsInTab
                        },
                    ) {
                        Icon(
                            if (allCollapsed) Icons.Rounded.UnfoldMore else Icons.Rounded.UnfoldLess,
                            contentDescription = tr(if (allCollapsed) "Mở rộng tất cả" else "Thu gọn tất cả"),
                        )
                    }
                }
                IconButton(
                    onClick = {
                        selectionMode = !selectionMode
                        if (!selectionMode) selectedIds = emptySet()
                    },
                ) {
                    Icon(
                        if (selectionMode) Icons.Rounded.Close else Icons.Rounded.SelectAll,
                        contentDescription = tr("Chọn nhiều"),
                    )
                }
                IconButton(
                    onClick = {
                        editingCategory = null
                        showFormSheet = true
                    },
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = tr("Thêm danh mục"))
                }
            },
        )

        AnimatedVisibility(visible = selectionMode) {
            Surface(
                color = semantic.primarySoft,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 4.dp),
                shape = RoundedCornerShape(14.dp),
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        "Đã chọn ${selectedIds.size}",
                        style = MaterialTheme.typography.titleSmall,
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        TextButton(
                            onClick = {
                                selectedIds = if (selectedIds.size == visibleNodes.size) emptySet()
                                else visibleNodes.map { it.category.id }.toSet()
                            },
                        ) {
                            Text(if (selectedIds.size == visibleNodes.size) "Bỏ chọn" else "Chọn hết")
                        }
                        Button(
                            onClick = { pendingDeleteIds = selectedIds.toList() },
                            enabled = selectedIds.isNotEmpty() && !state.mutating,
                        ) {
                            Icon(Icons.Rounded.DeleteOutline, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Xóa")
                        }
                    }
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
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
                    selected = typeFilter.isEmpty(),
                    onClick = { typeFilter = "" },
                    label = { Text("Tất cả") },
                )
            }

            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = { Text("Tìm danh mục...") },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                trailingIcon = {
                    if (searchQuery.isNotEmpty()) {
                        IconButton(onClick = { searchQuery = "" }) {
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
                modifier = Modifier.fillMaxWidth(),
            )
        }

        Spacer(Modifier.height(10.dp))

        if (visibleNodes.isEmpty()) {
            Box(Modifier.padding(20.dp)) {
                EmptyStateView(
                    title = "Chưa có danh mục",
                    subtitle = "Tạo danh mục cha và danh mục con để phân loại dòng tiền rõ ràng.",
                    icon = Icons.Rounded.Category,
                    actionLabel = "Thêm danh mục",
                    onAction = {
                        editingCategory = null
                        showFormSheet = true
                    },
                )
            }
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 88.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                items(visibleNodes, key = { it.category.id }) { node ->
                    val cat = node.category
                    val isSelected = cat.id in selectedIds
                    val isCollapsed = cat.id in collapsedIds
                    CategoryTreeRow(
                        node = node,
                        isCollapsed = isCollapsed,
                        selectionMode = selectionMode,
                        selected = isSelected,
                        onToggleExpand = {
                            collapsedIds = if (isCollapsed) collapsedIds - cat.id else collapsedIds + cat.id
                        },
                        onClick = {
                            if (selectionMode) {
                                selectedIds = if (isSelected) selectedIds - cat.id else selectedIds + cat.id
                            } else {
                                editingCategory = cat
                                showFormSheet = true
                            }
                        },
                        onDelete = { pendingDeleteIds = listOf(cat.id) },
                    )
                }
            }
        }
    }

    if (showFormSheet) {
        CategoryFormSheet(
            editing = editingCategory,
            defaultType = if (typeFilter == "income") "income" else "expense",
            allCategories = state.categories,
            busy = state.mutating,
            onSave = { name, type, icon, parentId ->
                onSaveCategory(editingCategory?.id, name, type, icon, parentId) {
                    showFormSheet = false
                }
            },
            onDismiss = { showFormSheet = false },
        )
    }

    pendingDeleteIds?.let { ids ->
        ConfirmActionDialog(
            title = if (ids.size > 1) "Xóa ${ids.size} danh mục?" else "Xóa danh mục?",
            message = "Danh mục đã chọn sẽ bị xóa khỏi hệ thống.",
            confirmLabel = "Xóa",
            destructive = true,
            onConfirm = {
                onDeleteCategories(ids)
                pendingDeleteIds = null
                selectionMode = false
                selectedIds = emptySet()
            },
            onDismiss = { pendingDeleteIds = null },
        )
    }
}

private fun isCategoryNodeVisible(
    category: Category,
    byId: Map<Long, Category>,
    collapsedIds: Set<Long>,
): Boolean {
    var parentId = category.parentId
    val visited = mutableSetOf(category.id)
    while (parentId != null && parentId > 0L) {
        if (!visited.add(parentId)) break
        if (parentId in collapsedIds) return false
        parentId = byId[parentId]?.parentId
    }
    return true
}

@Composable
private fun CategoryTreeRow(
    node: CategoryNode,
    isCollapsed: Boolean,
    selectionMode: Boolean,
    selected: Boolean,
    onToggleExpand: () -> Unit,
    onClick: () -> Unit,
    onDelete: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    val cat = node.category
    val isIncome = cat.type == "income"
    val tint = if (isIncome) semantic.income else semantic.expense
    val soft = if (isIncome) semantic.incomeSoft else semantic.expenseSoft

    MinimalCard(
        onClick = onClick,
        borderColor = if (selected) MaterialTheme.colorScheme.primary else semantic.border,
        containerColor = if (selected) semantic.primarySoft.copy(alpha = 0.45f) else MaterialTheme.colorScheme.surface,
        contentPadding = 12.dp,
        modifier = Modifier.padding(start = (node.depth * 18).coerceAtMost(72).dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            if (node.depth > 0) {
                Icon(
                    Icons.Rounded.SubdirectoryArrowRight,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(18.dp),
                )
            }

            if (selectionMode) {
                Icon(
                    Icons.Rounded.CheckCircle,
                    contentDescription = null,
                    tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.35f),
                )
            }

            CategoryIconBadge(
                iconName = cat.icon,
                tint = tint,
                containerColor = soft,
                size = 38.dp,
            )

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    cat.name,
                    style = MaterialTheme.typography.titleSmall,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        if (isIncome) "Thu nhập" else "Chi tiêu",
                        style = MaterialTheme.typography.labelSmall,
                        color = tint,
                    )
                    if (node.childCount > 0) {
                        Text(
                            "• ${node.childCount} mục con",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }

            if (node.childCount > 0) {
                IconButton(onClick = onToggleExpand, modifier = Modifier.size(34.dp)) {
                    Icon(
                        if (isCollapsed) Icons.Rounded.ChevronRight else Icons.Rounded.ExpandMore,
                        contentDescription = tr(if (isCollapsed) "Mở rộng" else "Thu gọn"),
                    )
                }
            }

            if (!selectionMode) {
                IconButton(onClick = onDelete, modifier = Modifier.size(34.dp)) {
                    Icon(
                        Icons.Rounded.DeleteOutline,
                        contentDescription = tr("Xóa"),
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(19.dp),
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CategoryFormSheet(
    editing: Category?,
    defaultType: String,
    allCategories: List<Category>,
    busy: Boolean,
    onSave: (name: String, type: String, icon: String, parentId: Long?) -> Unit,
    onDismiss: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var name by remember(editing) { mutableStateOf(editing?.name.orEmpty()) }
    var type by remember(editing) { mutableStateOf(editing?.type ?: defaultType) }
    var icon by remember(editing) { mutableStateOf(editing?.icon?.ifBlank { "tag" } ?: "tag") }
    var parentId by remember(editing) { mutableStateOf(editing?.parentId?.takeIf { it > 0L }) }
    var iconQuery by remember { mutableStateOf("") }
    var showParentPicker by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val unavailableParentIds = remember(editing?.id, allCategories) {
        FinanceAnalytics.getUnavailableParentIds(editing?.id, allCategories)
    }

    val eligibleParents = remember(allCategories, type, unavailableParentIds) {
        FinanceAnalytics.orderCategoriesAsTree(
            allCategories.filter { it.type == type && it.id !in unavailableParentIds }
        )
    }

    val selectedParentName = eligibleParents.firstOrNull { it.category.id == parentId }?.category?.name
        ?: "Không có (danh mục gốc)"

    var awesome by remember { mutableStateOf(icon.startsWith("fa-")) }
    val context = androidx.compose.ui.platform.LocalContext.current
    val options = remember(awesome) { if (awesome) FontAwesome.options(context) else CategoryIcons.options }
    val filteredIcons = remember(iconQuery, options) {
        val q = normalizeVietnamese(iconQuery)
        if (q.isBlank()) options
        else options.filter {
            normalizeVietnamese(it.label).contains(q) || it.name.contains(q, ignoreCase = true)
        }
    }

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
                if (editing == null) "Thêm danh mục" else "Sửa danh mục",
                style = MaterialTheme.typography.titleLarge,
            )

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = type == "expense",
                    onClick = {
                        if (type != "expense") {
                            type = "expense"
                            parentId = null
                        }
                    },
                    label = { Text("Chi tiêu") },
                )
                FilterChip(
                    selected = type == "income",
                    onClick = {
                        if (type != "income") {
                            type = "income"
                            parentId = null
                        }
                    },
                    label = { Text("Thu nhập") },
                )
            }

            OutlinedTextField(
                value = name,
                onValueChange = {
                    name = it
                    errorMsg = null
                },
                label = { Text("Tên danh mục") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = semantic.border,
                ),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedButton(
                onClick = { showParentPicker = true },
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Danh mục cha", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(
                        selectedParentName,
                        color = MaterialTheme.colorScheme.onSurface,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "Biểu tượng",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(!awesome, { awesome = false; iconQuery = "" }, { Text("Mặc định") })
                    FilterChip(awesome, { awesome = true; iconQuery = "" }, { Text("Font Awesome Free") })
                }
                OutlinedTextField(
                    value = iconQuery,
                    onValueChange = { iconQuery = it },
                    placeholder = { Text(if (awesome) "Tìm theo tên: car, star, solid…" else "Tìm biểu tượng (ví dụ: ăn, xe, lương)...") },
                    leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = MaterialTheme.colorScheme.primary,
                        unfocusedBorderColor = semantic.border,
                    ),
                    modifier = Modifier.fillMaxWidth(),
                )

                LazyVerticalGrid(
                    columns = GridCells.Fixed(4),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(190.dp),
                ) {
                    items(filteredIcons, key = { it.name }) { opt ->
                        val selected = opt.name == icon
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = if (selected) semantic.primarySoft else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f),
                            border = if (selected) BorderStroke(1.dp, MaterialTheme.colorScheme.primary) else null,
                            modifier = Modifier.clickable { icon = opt.name },
                        ) {
                            Column(
                                modifier = Modifier.padding(vertical = 8.dp, horizontal = 4.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                CategoryGlyph(
                                    opt.name,
                                    contentDescription = tr(opt.label),
                                    tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                                    modifier = Modifier.size(22.dp),
                                )
                                Text(
                                    opt.label,
                                    style = MaterialTheme.typography.labelSmall,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                    }
                }
            }

            if (errorMsg != null) {
                Text(errorMsg!!, style = MaterialTheme.typography.bodySmall, color = semantic.expense)
            }

            Button(
                onClick = {
                    if (name.isBlank()) {
                        errorMsg = "Vui lòng nhập tên danh mục."
                        return@Button
                    }
                    onSave(name.trim(), type, icon, parentId)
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
                    Text(if (editing == null) "Tạo danh mục" else "Lưu thay đổi")
                }
            }
        }
    }

    if (showParentPicker) {
        ModalBottomSheet(
            onDismissRequest = { showParentPicker = false },
            containerColor = MaterialTheme.colorScheme.surface,
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text("Chọn danh mục cha", style = MaterialTheme.typography.titleMedium)
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = if (parentId == null) semantic.primarySoft else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable {
                            parentId = null
                            showParentPicker = false
                        },
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Không có (danh mục gốc)", style = MaterialTheme.typography.bodyMedium)
                        if (parentId == null) Icon(Icons.Rounded.Check, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                    }
                }

                LazyColumn(
                    modifier = Modifier.heightIn(max = 320.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    items(eligibleParents, key = { it.category.id }) { node ->
                        val cat = node.category
                        val selected = parentId == cat.id
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = if (selected) semantic.primarySoft else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(start = (node.depth * 14).coerceAtMost(42).dp)
                                .clickable {
                                    parentId = cat.id
                                    showParentPicker = false
                                },
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                CategoryIconBadge(
                                    iconName = cat.icon,
                                    tint = MaterialTheme.colorScheme.primary,
                                    containerColor = MaterialTheme.colorScheme.surface,
                                    size = 32.dp,
                                )
                                Text(cat.name, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
                                if (selected) Icon(Icons.Rounded.Check, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            }
                        }
                    }
                }
            }
        }
    }
}
