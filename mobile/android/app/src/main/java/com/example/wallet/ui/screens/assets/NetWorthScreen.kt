package com.example.wallet.ui.screens.assets

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.wallet.core.formatMoney
import com.example.wallet.data.market.AssetHoldingsStore
import com.example.wallet.data.market.MarketDataRepository
import com.example.wallet.data.market.MarketPoint
import com.example.wallet.data.market.MarketQuote
import com.example.wallet.data.market.MarketQuoteCache
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.theme.WalletThemeTokens
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.time.LocalDate
import java.time.format.DateTimeFormatter

@Composable
fun NetWorthScreen(userId: Long, walletBalance: Double, onBack: () -> Unit) {
    val context = LocalContext.current
    val assets = MarketDataRepository.assets
    var holdings by remember(userId) { mutableStateOf(AssetHoldingsStore.load(context, userId)) }
    var quotes by remember { mutableStateOf(MarketQuoteCache.load(context)) }
    var history by remember { mutableStateOf<List<MarketPoint>>(emptyList()) }
    var selectedId by remember { mutableStateOf("gold") }
    var periodDays by remember { mutableIntStateOf(7) }
    var refreshKey by remember { mutableIntStateOf(0) }
    var loadingQuotes by remember { mutableStateOf(false) }
    var loadingHistory by remember { mutableStateOf(false) }
    var quoteError by remember { mutableStateOf<String?>(null) }
    var historyError by remember { mutableStateOf<String?>(null) }
    var editAssetId by remember { mutableStateOf<String?>(null) }
    var amountInput by remember { mutableStateOf("") }
    val selectedAsset = assets.first { it.id == selectedId }
    val selectedQuote = quotes[selectedId]
    val semantic = WalletThemeTokens.colors

    LaunchedEffect(refreshKey) {
        loadingQuotes = true
        quoteError = null
        runCatching { withContext(Dispatchers.IO) { MarketDataRepository.fetchLatest() } }
            .onSuccess {
                quotes = it
                MarketQuoteCache.save(context, it)
            }
            .onFailure { quoteError = "Chưa tải được giá mới. Kiểm tra kết nối rồi thử làm mới." }
        loadingQuotes = false
    }

    LaunchedEffect(selectedId, periodDays, refreshKey) {
        loadingHistory = true
        historyError = null
        history = emptyList()
        runCatching {
            withContext(Dispatchers.IO) { MarketDataRepository.fetchHistory(selectedAsset, periodDays) }
        }.onSuccess { history = it }
            .onFailure { historyError = "Chưa tải được lịch sử giá cho tài sản này." }
        loadingHistory = false
    }

    val declaredAssets = holdings.entries.sumOf { (id, amount) -> amount * (quotes[id]?.priceVnd ?: 0.0) }
    val netWorth = walletBalance + declaredAssets
    val firstValue = history.firstOrNull()?.priceVnd
    val lastValue = history.lastOrNull()?.priceVnd
    val changePercent = if (firstValue != null && firstValue > 0.0 && lastValue != null) {
        (lastValue - firstValue) / firstValue * 100.0
    } else null

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Tài sản ròng",
            subtitle = "Vàng, bạc và ngoại tệ",
            onBack = onBack,
            actions = {
                IconButton(onClick = { refreshKey++ }, enabled = !loadingQuotes && !loadingHistory) {
                    Icon(Icons.Rounded.Refresh, contentDescription = tr("Làm mới giá"))
                }
            },
        )
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 8.dp, bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item {
                MinimalCard(modifier = Modifier.fillMaxWidth()) {
                    Text("Tổng tài sản ròng ước tính", style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(6.dp))
                    Text(formatMoney(netWorth), style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary)
                    Text(
                        "Gồm số dư ví (${formatMoney(walletBalance)}) và tài sản anh đã khai báo theo giá tham chiếu.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    if (loadingQuotes) CircularProgressIndicator(modifier = Modifier.padding(top = 12.dp).size(20.dp), strokeWidth = 2.dp)
                    quoteError?.let { Text(it, modifier = Modifier.padding(top = 8.dp), color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                }
            }

            item {
                MinimalCard(modifier = Modifier.fillMaxWidth()) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(selectedAsset.name, style = MaterialTheme.typography.titleMedium)
                            Text(
                                selectedQuote?.let { "${formatMoney(it.priceVnd)} / ${selectedAsset.unit}" } ?: "Đang tải giá tham chiếu…",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        changePercent?.let { value ->
                            Text(
                                String.format("%+.2f%%", value),
                                color = if (value >= 0.0) semantic.income else semantic.expense,
                                style = MaterialTheme.typography.titleMedium,
                            )
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 12.dp)) {
                        FilterChip(selected = periodDays == 7, onClick = { periodDays = 7 }, label = { Text("Tuần") })
                        FilterChip(selected = periodDays == 30, onClick = { periodDays = 30 }, label = { Text("Tháng") })
                    }
                    when {
                        loadingHistory -> CircularProgressIndicator(modifier = Modifier.padding(vertical = 28.dp).size(24.dp), strokeWidth = 2.dp)
                        historyError != null -> Text(historyError.orEmpty(), modifier = Modifier.padding(vertical = 24.dp), color = MaterialTheme.colorScheme.error)
                        history.isEmpty() -> Text("Chưa có dữ liệu biểu đồ.", modifier = Modifier.padding(vertical = 24.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
                        else -> {
                            PriceHistoryChart(history, Modifier.fillMaxWidth().height(170.dp).padding(top = 16.dp))
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(history.first().date.format(DateTimeFormatter.ofPattern("dd/MM")), style = MaterialTheme.typography.labelSmall)
                                Text(history.last().date.format(DateTimeFormatter.ofPattern("dd/MM")), style = MaterialTheme.typography.labelSmall)
                            }
                            val difference = (lastValue ?: 0.0) - (firstValue ?: 0.0)
                            Text(
                                "Biến động: ${if (difference >= 0) "+" else ""}${formatMoney(difference)} trong ${if (periodDays == 7) "7" else "30"} ngày",
                                style = MaterialTheme.typography.bodySmall,
                                color = if (difference >= 0.0) semantic.income else semantic.expense,
                            )
                        }
                    }
                    Text(
                        "Giá kim loại là giá giao ngay tham khảo, không phải giá mua/bán của tiệm. Tỷ giá ngoại tệ là tỷ giá tham chiếu.",
                        modifier = Modifier.padding(top = 10.dp),
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Nguồn: ", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(
                            "AlyawmGold",
                            modifier = Modifier.clickable {
                                context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://alyawmgold.com/")))
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary,
                        )
                        Text(" · ", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(
                            "Frankfurter",
                            modifier = Modifier.clickable {
                                context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://frankfurter.dev/")))
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }
                }
            }

            item {
                Text("Tài sản của anh", style = MaterialTheme.typography.titleMedium)
            }
            items(assets, key = { it.id }) { asset ->
                val amount = holdings[asset.id] ?: 0.0
                val quote = quotes[asset.id]
                val isSelected = selectedId == asset.id
                Surface(
                    modifier = Modifier.fillMaxWidth().clickable { selectedId = asset.id },
                    shape = RoundedCornerShape(18.dp),
                    color = if (isSelected) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f) else MaterialTheme.colorScheme.surface,
                    border = androidx.compose.foundation.BorderStroke(1.dp, if (isSelected) MaterialTheme.colorScheme.primary.copy(alpha = 0.4f) else semantic.border),
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(asset.name, style = MaterialTheme.typography.titleSmall)
                                Text(
                                    if (amount > 0.0) "${formatQuantity(amount)} ${asset.unit} · ${formatMoney(amount * (quote?.priceVnd ?: 0.0))}"
                                    else "Chưa nhập số lượng sở hữu",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            TextButton(onClick = {
                                editAssetId = asset.id
                                amountInput = if (amount > 0) amount.toString() else ""
                            }) {
                                Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                                Text(if (amount > 0.0) "Sửa" else "Thêm")
                            }
                        }
                        Text(
                            quote?.let { "Giá: ${formatMoney(it.priceVnd)} / ${asset.unit} · ${it.asOf.take(10)}" } ?: "Chưa có giá tham chiếu",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }
    }

    editAssetId?.let { id ->
        val asset = assets.first { it.id == id }
        AlertDialog(
            onDismissRequest = { editAssetId = null },
            title = { Text("Số lượng ${asset.name}") },
            text = {
                OutlinedTextField(
                    value = amountInput,
                    onValueChange = { amountInput = it.filter { char -> char.isDigit() || char == '.' || char == ',' } },
                    label = { Text("Số lượng (${asset.unit})") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    singleLine = true,
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    val amount = amountInput.replace(',', '.').toDoubleOrNull()
                    holdings = if (amount == null || amount <= 0.0) holdings - id else holdings + (id to amount)
                    AssetHoldingsStore.save(context, userId, holdings)
                    editAssetId = null
                }) { Text("Lưu") }
            },
            dismissButton = { TextButton(onClick = { editAssetId = null }) { Text("Hủy") } },
        )
    }
}

@Composable
private fun PriceHistoryChart(points: List<MarketPoint>, modifier: Modifier = Modifier) {
    val color = MaterialTheme.colorScheme.primary
    val gridColor = MaterialTheme.colorScheme.outlineVariant
    Canvas(modifier = modifier) {
        if (points.isEmpty()) return@Canvas
        val minValue = points.minOf { it.priceVnd }
        val maxValue = points.maxOf { it.priceVnd }
        val range = (maxValue - minValue).takeIf { it > 0.0 } ?: maxValue.coerceAtLeast(1.0) * 0.01
        val inset = 8.dp.toPx()
        val chartHeight = size.height - inset * 2
        val chartWidth = size.width - inset * 2
        repeat(4) { index ->
            val y = inset + chartHeight * index / 3f
            drawLine(gridColor, androidx.compose.ui.geometry.Offset(inset, y), androidx.compose.ui.geometry.Offset(size.width - inset, y), strokeWidth = 1.dp.toPx())
        }
        val path = Path()
        points.forEachIndexed { index, point ->
            val x = if (points.size == 1) size.width / 2f else inset + chartWidth * index / (points.size - 1)
            val y = inset + chartHeight * (1f - ((point.priceVnd - minValue) / range).toFloat())
            if (index == 0) path.moveTo(x, y) else path.lineTo(x, y)
        }
        drawPath(path, color, style = Stroke(width = 3.dp.toPx(), cap = StrokeCap.Round))
        points.forEachIndexed { index, point ->
            if (index == 0 || index == points.lastIndex) {
                val x = if (points.size == 1) size.width / 2f else inset + chartWidth * index / (points.size - 1)
                val y = inset + chartHeight * (1f - ((point.priceVnd - minValue) / range).toFloat())
                drawCircle(color, radius = 5.dp.toPx(), center = androidx.compose.ui.geometry.Offset(x, y))
            }
        }
    }
}

private fun formatQuantity(value: Double): String = String.format("%.4f", value).trimEnd('0').trimEnd('.')
