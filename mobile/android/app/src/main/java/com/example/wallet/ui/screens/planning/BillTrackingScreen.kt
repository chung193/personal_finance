package com.example.wallet.ui.screens.planning

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.wallet.core.formatMoney
import com.example.wallet.data.model.CategoryTrendRow
import com.example.wallet.data.remote.ApiClient
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.theme.WalletThemeTokens
import java.time.LocalDate
import java.time.temporal.ChronoUnit

private val periods = listOf("day" to "Ngày", "week" to "Tuần", "month" to "Tháng")

private fun periodStart(date: LocalDate, period: String): LocalDate = when (period) {
    "week" -> date.minusDays((date.dayOfWeek.value - 1).toLong())
    "month" -> date.withDayOfMonth(1)
    else -> date
}

private fun nextPeriod(date: LocalDate, period: String): LocalDate = when (period) {
    "day" -> date.plusDays(1)
    "week" -> date.plusWeeks(1)
    else -> date.plusMonths(1)
}

private fun buildPeriods(from: LocalDate, to: LocalDate, period: String): List<String> {
    val result = mutableListOf<String>()
    var cursor = periodStart(from, period)
    while (!cursor.isAfter(to) && result.size < 800) {
        result.add(cursor.toString())
        cursor = nextPeriod(cursor, period)
    }
    return result
}

private fun periodLabel(value: String, period: String): String = when (period) {
    "month" -> value.take(7)
    "week" -> "Từ ${value.takeLast(2)}/${value.take(7).takeLast(2)}"
    else -> value.takeLast(5).let { "${it.takeLast(2)}/${it.take(2)}" }
}

/** Android equivalent of the web "Theo dõi hóa đơn" page. */
@Composable
fun BillTrackingScreen(
    state: WalletUiState,
    onBack: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    val today = LocalDate.now()
    var fromText by remember { mutableStateOf(today.withDayOfMonth(1).toString()) }
    var toText by remember { mutableStateOf(today.toString()) }
    var period by remember { mutableStateOf("week") }
    var selectedIds by remember { mutableStateOf(setOf<Long>()) }
    var rows by remember { mutableStateOf<List<CategoryTrendRow>>(emptyList()) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var selectedPeriod by remember { mutableStateOf<String?>(null) }

    val expenseCategories = remember(state.categories) { state.categories.filter { it.type == "expense" } }
    LaunchedEffect(expenseCategories) {
        if (selectedIds.isEmpty() && expenseCategories.isNotEmpty()) {
            selectedIds = setOf(expenseCategories.first().id)
        }
    }

    val fromDate = runCatching { LocalDate.parse(fromText) }.getOrNull()
    val toDate = runCatching { LocalDate.parse(toText) }.getOrNull()
    val rangeValid = fromDate != null && toDate != null && !fromDate.isAfter(toDate) &&
        ChronoUnit.DAYS.between(fromDate, toDate) <= 366 * 3

    LaunchedEffect(state.session?.token, fromText, toText, period, selectedIds) {
        val token = state.session?.token ?: return@LaunchedEffect
        if (!rangeValid || selectedIds.isEmpty()) {
            rows = emptyList()
            return@LaunchedEffect
        }
        loading = true
        error = null
        try {
            rows = ApiClient.getCategoryTrends(
                token = token,
                fromDate = fromText,
                toDate = toText,
                period = period,
                categoryIds = selectedIds.toList(),
            ).rows
        } catch (e: Exception) {
            rows = emptyList()
            error = e.message?.takeIf { it.isNotBlank() } ?: "Không tải được dữ liệu theo dõi."
        } finally {
            loading = false
        }
    }

    val visiblePeriods = if (rangeValid) buildPeriods(fromDate!!, toDate!!, period) else emptyList()
    val selectedCategories = expenseCategories.filter { it.id in selectedIds }
    val totals = selectedCategories.associateWith { category ->
        rows.filter { it.categoryId == category.id }.sumOf { it.amount }
    }
    val values = rows.associate { "${it.period}:${it.categoryId}" to it.amount }
    val maximum = values.values.maxOrNull() ?: 0.0
    val ceiling = maxOf(1.0, maximum * 1.12)

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Theo dõi hóa đơn",
            subtitle = "So sánh chi tiêu theo danh mục",
            onBack = onBack,
        )

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 88.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item {
                MinimalCard {
                    Text("Khoảng thời gian", style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = fromText,
                        onValueChange = { fromText = it },
                        label = { Text("Từ ngày (YYYY-MM-DD)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Spacer(Modifier.height(8.dp))
                    OutlinedTextField(
                        value = toText,
                        onValueChange = { toText = it },
                        label = { Text("Đến ngày (YYYY-MM-DD)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    if (!rangeValid) {
                        Text(
                            "Chọn khoảng ngày hợp lệ (tối đa 3 năm).",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.error,
                        )
                    }
                    Spacer(Modifier.height(12.dp))
                    Text("Gom theo", style = MaterialTheme.typography.titleSmall)
                    Spacer(Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        periods.forEach { (key, label) ->
                            FilterChip(
                                selected = period == key,
                                onClick = { period = key },
                                label = { Text(label) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = MaterialTheme.colorScheme.primary,
                                    selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                                ),
                            )
                        }
                    }
                    Spacer(Modifier.height(12.dp))
                    Text(
                        "Danh mục chi tiêu (tối đa 20)",
                        style = MaterialTheme.typography.titleSmall,
                    )
                    Spacer(Modifier.height(6.dp))
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(expenseCategories) { category ->
                            val active = category.id in selectedIds
                            FilterChip(
                                selected = active,
                                onClick = {
                                    selectedIds = if (active) selectedIds - category.id
                                    else if (selectedIds.size < 20) selectedIds + category.id else selectedIds
                                },
                                label = { Text(category.name) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = MaterialTheme.colorScheme.primary,
                                    selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                                ),
                            )
                        }
                    }
                    if (expenseCategories.isEmpty()) {
                        Text(
                            "Chưa có danh mục chi tiêu.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }

            error?.let { message ->
                item {
                    Text(message, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                }
            }

            if (selectedIds.isEmpty() && expenseCategories.isNotEmpty()) {
                item { Text("Chọn ít nhất một danh mục để xem theo dõi.") }
            } else {
                items(totals.keys.toList()) { category ->
                    val color = semantic.chartColors[selectedCategories.indexOf(category) % semantic.chartColors.size]
                    MinimalCard {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(10.dp).clip(CircleShape).background(color))
                            Spacer(Modifier.size(10.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(category.name, style = MaterialTheme.typography.bodySmall)
                                Text(
                                    formatMoney(totals[category] ?: 0.0),
                                    style = MaterialTheme.typography.titleMedium,
                                    color = color,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                    }
                }

                item {
                    MinimalCard {
                        Text("Biểu đồ chi tiêu", style = MaterialTheme.typography.titleMedium)
                        Spacer(Modifier.height(12.dp))
                        if (visiblePeriods.isEmpty()) {
                            Text(
                                "Chọn khoảng ngày hợp lệ để xem biểu đồ.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        } else {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                selectedCategories.forEachIndexed { index, category ->
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Box(
                                            Modifier.size(8.dp).clip(CircleShape)
                                                .background(semantic.chartColors[index % semantic.chartColors.size])
                                        )
                                        Spacer(Modifier.size(4.dp))
                                        Text(
                                            category.name,
                                            style = MaterialTheme.typography.labelSmall,
                                            maxLines = 1,
                                        )
                                    }
                                }
                            }
                            Spacer(Modifier.height(10.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth().height(190.dp),
                                verticalAlignment = Alignment.Bottom,
                                horizontalArrangement = Arrangement.spacedBy(2.dp),
                            ) {
                                visiblePeriods.forEach { entry ->
                                    Column(
                                        modifier = Modifier
                                            .weight(1f)
                                            .fillMaxHeight()
                                            .clickable { selectedPeriod = entry },
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.Bottom,
                                    ) {
                                        Row(
                                            modifier = Modifier.height(150.dp).fillMaxWidth(),
                                            verticalAlignment = Alignment.Bottom,
                                            horizontalArrangement = Arrangement.spacedBy(1.dp),
                                        ) {
                                            selectedCategories.forEachIndexed { index, category ->
                                                val value = values["$entry:${category.id}"] ?: 0.0
                                                Box(
                                                    modifier = Modifier
                                                        .weight(1f)
                                                        .fillMaxHeight((value / ceiling).toFloat().coerceIn(0f, 1f))
                                                        .clip(RoundedCornerShape(topStart = 3.dp, topEnd = 3.dp))
                                                        .background(
                                                            if (selectedPeriod == entry) MaterialTheme.colorScheme.primary
                                                            else semantic.chartColors[index % semantic.chartColors.size]
                                                        ),
                                                )
                                            }
                                        }
                                        Text(
                                            periodLabel(entry, period),
                                            style = MaterialTheme.typography.labelSmall,
                                            maxLines = 1,
                                        )
                                    }
                                }
                            }
                            val active = selectedPeriod
                            if (active != null) {
                                Spacer(Modifier.height(10.dp))
                                Text(
                                    periodLabel(active, period),
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.SemiBold,
                                )
                                selectedCategories.forEachIndexed { index, category ->
                                    val value = values["$active:${category.id}"] ?: 0.0
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                    ) {
                                        Text(category.name, style = MaterialTheme.typography.bodySmall)
                                        Text(
                                            formatMoney(value),
                                            style = MaterialTheme.typography.bodySmall,
                                            color = semantic.chartColors[index % semantic.chartColors.size],
                                        )
                                    }
                                }
                            }
                        }
                        if (loading) {
                            Spacer(Modifier.height(8.dp))
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp)
                                Spacer(Modifier.size(8.dp))
                                Text("Đang cập nhật biểu đồ…", style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
            }
        }
    }
}
