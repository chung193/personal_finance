package com.example.wallet.ui.screens.budgets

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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.DeleteSweep
import androidx.compose.material.icons.rounded.Savings
import androidx.compose.material.icons.rounded.Save
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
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
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.wallet.core.evaluateMoneyExpression
import com.example.wallet.core.formatMoney
import com.example.wallet.core.toMonthString
import com.example.wallet.data.model.Category
import com.example.wallet.ui.BudgetDraftItem
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.AnimatedProgressBar
import com.example.wallet.ui.components.CategoryIconBadge
import com.example.wallet.ui.components.ConfirmActionDialog
import com.example.wallet.ui.components.EmptyStateView
import com.example.wallet.ui.components.ErrorStateView
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.components.MoneyCalculatorField
import com.example.wallet.ui.components.MonthSwitcherBar
import com.example.wallet.ui.theme.WalletThemeTokens
import java.time.YearMonth
import kotlin.math.abs
import kotlin.math.roundToInt

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BudgetsScreen(
    state: WalletUiState,
    onBack: () -> Unit,
    onMonthChange: (YearMonth) -> Unit,
    onRefresh: () -> Unit,
    onAddDraft: (Category, Long) -> Unit,
    onUpdateDraftAmount: (Long, String) -> Unit,
    onRemoveDraft: (Long) -> Unit,
    onSaveBudgets: () -> Unit,
    onCopyPrevious: () -> Unit,
    onClearMonth: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var showAddSheet by remember { mutableStateOf(false) }
    var confirmCopy by remember { mutableStateOf(false) }
    var confirmClear by remember { mutableStateOf(false) }

    val availableCategories = remember(state.budgetExpenseCategories, state.budgetDrafts) {
        val usedIds = state.budgetDrafts.map { it.category.id }.toSet()
        state.budgetExpenseCategories.filter { it.id !in usedIds }
    }

    val totalBudget = state.budgetDrafts.sumOf { it.amountInput.toDoubleOrNull() ?: 0.0 }
    val totalSpent = state.budgetDrafts.sumOf { it.spent }
    val totalRemaining = totalBudget - totalSpent
    val overallProgress = if (totalBudget > 0.0) (totalSpent / totalBudget).toFloat() else 0f

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Ngân sách",
            subtitle = "Tháng ${state.budgetMonth.toMonthString()}",
            onBack = onBack,
            actions = {
                IconButton(
                    onClick = { confirmCopy = true },
                    enabled = !state.mutating,
                ) {
                    Icon(Icons.Rounded.ContentCopy, contentDescription = tr("Sao chép tháng trước"))
                }
                if (state.budgetDrafts.isNotEmpty()) {
                    IconButton(
                        onClick = { confirmClear = true },
                        enabled = !state.mutating,
                    ) {
                        Icon(
                            Icons.Rounded.DeleteSweep,
                            contentDescription = tr("Xóa ngân sách tháng"),
                            tint = semantic.expense,
                        )
                    }
                }
            },
        )

        MonthSwitcherBar(
            month = state.budgetMonth,
            onMonthChange = onMonthChange,
            allowFutureMonths = true,
            modifier = Modifier.padding(horizontal = 20.dp),
        )

        Spacer(Modifier.height(10.dp))

        PullToRefreshBox(
            isRefreshing = state.budgetLoading && state.budgetDrafts.isNotEmpty(),
            onRefresh = onRefresh,
            modifier = Modifier.weight(1f),
        ) {
            when {
                state.budgetError != null && state.budgetDrafts.isEmpty() -> {
                    Box(Modifier.padding(20.dp)) {
                        ErrorStateView(message = state.budgetError, onRetry = onRefresh)
                    }
                }
                state.budgetLoading && state.budgetDrafts.isEmpty() -> {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator()
                    }
                }
                else -> {
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 104.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        item {
                            BudgetSummaryCard(
                                totalBudget = totalBudget,
                                totalSpent = totalSpent,
                                totalRemaining = totalRemaining,
                                progress = overallProgress,
                            )
                        }

                        item {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    "Danh mục (${state.budgetDrafts.size})",
                                    style = MaterialTheme.typography.titleMedium,
                                )
                                OutlinedButton(
                                    onClick = { showAddSheet = true },
                                    enabled = availableCategories.isNotEmpty() && !state.mutating,
                                    shape = RoundedCornerShape(12.dp),
                                ) {
                                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Thêm danh mục")
                                }
                            }
                        }

                        if (state.budgetDrafts.isEmpty()) {
                            item {
                                EmptyStateView(
                                    title = "Chưa có ngân sách tháng này",
                                    subtitle = "Thêm từng danh mục chi tiêu hoặc sao chép nhanh từ tháng trước.",
                                    icon = Icons.Rounded.Savings,
                                    actionLabel = if (availableCategories.isNotEmpty()) "Thêm danh mục" else "Sao chép tháng trước",
                                    onAction = {
                                        if (availableCategories.isNotEmpty()) showAddSheet = true else confirmCopy = true
                                    },
                                )
                            }
                        } else {
                            items(state.budgetDrafts, key = { it.category.id }) { draft ->
                                BudgetDraftCard(
                                    draft = draft,
                                    onAmountChange = { onUpdateDraftAmount(draft.category.id, it) },
                                    onRemove = { onRemoveDraft(draft.category.id) },
                                )
                            }
                        }
                    }
                }
            }
        }

        AnimatedVisibility(visible = state.budgetDirty) {
            Surface(
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, semantic.border),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .navigationBarsPadding()
                        .padding(horizontal = 20.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            "Có thay đổi chưa lưu",
                            style = MaterialTheme.typography.labelLarge,
                        )
                        Text(
                            "Tổng: ${formatMoney(totalBudget)}",
                            style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"),
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Button(
                        onClick = onSaveBudgets,
                        enabled = !state.mutating,
                        shape = RoundedCornerShape(12.dp),
                    ) {
                        if (state.mutating) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(18.dp),
                                strokeWidth = 2.dp,
                                color = MaterialTheme.colorScheme.onPrimary,
                            )
                        } else {
                            Icon(Icons.Rounded.Save, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Lưu ngân sách")
                        }
                    }
                }
            }
        }
    }

    if (showAddSheet) {
        AddBudgetCategorySheet(
            categories = availableCategories,
            onAdd = { cat, amt ->
                onAddDraft(cat, amt)
                showAddSheet = false
            },
            onDismiss = { showAddSheet = false },
        )
    }

    if (confirmCopy) {
        ConfirmActionDialog(
            title = "Sao chép ngân sách tháng trước",
            message = "Ngân sách từ tháng trước sẽ được áp dụng cho tháng ${state.budgetMonth.toMonthString()}.",
            confirmLabel = "Sao chép",
            destructive = false,
            onConfirm = {
                confirmCopy = false
                onCopyPrevious()
            },
            onDismiss = { confirmCopy = false },
        )
    }

    if (confirmClear) {
        ConfirmActionDialog(
            title = "Xóa toàn bộ ngân sách tháng?",
            message = "Mọi hạn mức đã cài đặt trong tháng ${state.budgetMonth.toMonthString()} sẽ bị xóa.",
            confirmLabel = "Xóa tất cả",
            destructive = true,
            onConfirm = {
                confirmClear = false
                onClearMonth()
            },
            onDismiss = { confirmClear = false },
        )
    }
}

@Composable
private fun BudgetSummaryCard(
    totalBudget: Double,
    totalSpent: Double,
    totalRemaining: Double,
    progress: Float,
) {
    val semantic = WalletThemeTokens.colors
    val over = totalRemaining < 0.0
    MinimalCard {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            SummaryMetric(
                label = "Tổng hạn mức",
                value = formatMoney(totalBudget),
                valueColor = MaterialTheme.colorScheme.onSurface,
                modifier = Modifier.weight(1f),
            )
            SummaryMetric(
                label = "Đã chi",
                value = formatMoney(totalSpent),
                valueColor = semantic.expense,
                modifier = Modifier.weight(1f),
            )
            SummaryMetric(
                label = if (over) "Vượt mức" else "Còn lại",
                value = formatMoney(abs(totalRemaining)),
                valueColor = if (over) semantic.expense else semantic.income,
                modifier = Modifier.weight(1f),
            )
        }
        Spacer(Modifier.height(14.dp))
        AnimatedProgressBar(
            progress = progress,
            color = if (over) semantic.expense else MaterialTheme.colorScheme.primary,
        )
        Spacer(Modifier.height(6.dp))
        val pct = (progress * 100f).roundToInt()
        Text(
            "Đã sử dụng $pct% ngân sách tháng",
            style = MaterialTheme.typography.labelSmall.copy(fontFeatureSettings = "tnum"),
            color = if (over) semantic.expense else MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun SummaryMetric(
    label: String,
    value: String,
    valueColor: androidx.compose.ui.graphics.Color,
    modifier: Modifier = Modifier,
) {
    Column(modifier = modifier) {
        Text(
            label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Spacer(Modifier.height(2.dp))
        Text(
            value,
            style = MaterialTheme.typography.titleSmall.copy(
                fontWeight = FontWeight.SemiBold,
                fontFeatureSettings = "tnum",
            ),
            color = valueColor,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun BudgetDraftCard(
    draft: BudgetDraftItem,
    onAmountChange: (String) -> Unit,
    onRemove: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    val limit = draft.amountInput.toDoubleOrNull() ?: 0.0
    val over = limit > 0.0 && draft.spent > limit
    val ratio = if (limit > 0.0) (draft.spent / limit).toFloat() else 0f

    MinimalCard {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            CategoryIconBadge(
                iconName = draft.category.icon,
                tint = if (over) semantic.expense else MaterialTheme.colorScheme.primary,
                containerColor = if (over) semantic.expenseSoft else semantic.primarySoft,
            )
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        draft.category.name,
                        style = MaterialTheme.typography.titleSmall,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f, fill = false),
                    )
                    if (over) {
                        Surface(shape = RoundedCornerShape(6.dp), color = semantic.expenseSoft) {
                            Text(
                                "Vượt ${formatMoney(draft.spent - limit)}",
                                style = MaterialTheme.typography.labelSmall,
                                color = semantic.expense,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                            )
                        }
                    }
                }
                Text(
                    "Đã chi: ${formatMoney(draft.spent)}",
                    style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            IconButton(onClick = onRemove) {
                Icon(
                    Icons.Rounded.DeleteOutline,
                    contentDescription = tr("Gỡ danh mục"),
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        Spacer(Modifier.height(10.dp))
        AnimatedProgressBar(
            progress = ratio,
            color = if (over) semantic.expense else MaterialTheme.colorScheme.primary,
        )
        Spacer(Modifier.height(12.dp))

        val parsed = draft.amountInput.toLongOrNull()
        val isValid = parsed != null && parsed > 0L
        OutlinedTextField(
            value = draft.amountInput,
            onValueChange = { next ->
                if (next.all { it.isDigit() } && next.length <= 15) {
                    onAmountChange(next)
                }
            },
            label = { Text("Hạn mức (₫)") },
            singleLine = true,
            isError = !isValid,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
            supportingText = {
                Text(
                    if (isValid) formatMoney(parsed)
                    else "Nhập hạn mức lớn hơn 0",
                    color = if (isValid) MaterialTheme.colorScheme.onSurfaceVariant else semantic.expense,
                )
            },
            shape = RoundedCornerShape(12.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = MaterialTheme.colorScheme.primary,
                unfocusedBorderColor = semantic.border,
            ),
            modifier = Modifier.fillMaxWidth(),
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AddBudgetCategorySheet(
    categories: List<Category>,
    onAdd: (Category, Long) -> Unit,
    onDismiss: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var selectedCategory by remember(categories) { mutableStateOf(categories.firstOrNull()) }
    var amountExpr by remember { mutableStateOf("") }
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
            Text("Thêm danh mục ngân sách", style = MaterialTheme.typography.titleLarge)

            Text(
                "Chọn danh mục chi tiêu",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 220.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                items(categories, key = { it.id }) { cat ->
                    val selected = cat.id == selectedCategory?.id
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = if (selected) semantic.primarySoft else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f),
                        border = if (selected) BorderStroke(1.dp, MaterialTheme.colorScheme.primary) else null,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { selectedCategory = cat },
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
                                size = 34.dp,
                            )
                            Text(
                                cat.name,
                                style = MaterialTheme.typography.bodyMedium.copy(
                                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                                ),
                                modifier = Modifier.weight(1f),
                            )
                            if (selected) {
                                Icon(Icons.Rounded.Check, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            }
                        }
                    }
                }
            }

            MoneyCalculatorField(
                value = amountExpr,
                onValueChange = {
                    amountExpr = it
                    errorMsg = null
                },
                label = "Hạn mức tháng",
                isError = errorMsg != null,
                errorText = errorMsg,
            )

            Button(
                onClick = {
                    val cat = selectedCategory ?: return@Button
                    val amount = evaluateMoneyExpression(amountExpr)
                    if (amount == null || amount <= 0L) {
                        errorMsg = "Nhập số tiền hợp lệ lớn hơn 0."
                        return@Button
                    }
                    onAdd(cat, amount)
                },
                enabled = selectedCategory != null,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
            ) {
                Text("Thêm vào ngân sách")
            }
        }
    }
}
