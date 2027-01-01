package com.example.wallet.ui.screens.planning

import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import com.example.wallet.core.formatMoney
import com.example.wallet.data.analytics.*
import com.example.wallet.data.model.Transaction
import java.time.Year

private val green = Color(0xff059669)
private val rose = Color(0xffe34a68)

@Composable
internal fun Reports(
    transactions: List<Transaction>,
    byYear: (@Composable (Int) -> List<Transaction>?)? = null,
) {
    val current = Year.now().value
    var year by remember { mutableIntStateOf(current) }
    var quarter by remember { mutableIntStateOf(0) }
    var expense by remember { mutableStateOf(true) }

    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        TextButton(onClick = { year-- }, enabled = year > current - 29) { Text("‹ Năm trước") }
        Text("$year", style = MaterialTheme.typography.titleLarge)
        TextButton(onClick = { year++ }, enabled = year < current) { Text("Năm sau ›") }
    }
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        (0..4).forEach { q ->
            FilterChip(q == quarter, { quarter = q }, { Text(if (q == 0) "Cả năm" else "Quý $q") })
        }
    }
    val source = if (byYear == null) transactions else byYear(year) ?: return
    val report = remember(source, year, quarter, expense) {
        periodReport(source, year, quarter, if (expense) "expense" else "income")
    }
    val assistant = remember(source, year, quarter) {
        financeAssistantReport(source, year, quarter)
    }
    val rows = report.months
    val income = rows.sumOf { it.income }
    val spent = rows.sumOf { it.expense }
    FinanceAssistantCard(assistant)
    Panel {
        Text("Còn lại ${formatMoney(income - spent)}", style = MaterialTheme.typography.titleLarge)
        Text("${tr("Thu")} ${formatMoney(income)}", color = green)
        Text("${tr("Chi")} ${formatMoney(spent)}", color = rose)
    }
    Panel {
        Text("Thu chi theo tháng", style = MaterialTheme.typography.titleMedium)
        var index by remember(rows) { mutableIntStateOf(rows.indexOfLast { it.income + it.expense > 0 }.coerceAtLeast(0)) }
        val max = rows.maxOf { maxOf(it.income, it.expense) }.coerceAtLeast(1.0)
        val grid = MaterialTheme.colorScheme.outlineVariant
        val width = maxOf(300, rows.size * 44).dp
        Column(Modifier.horizontalScroll(rememberScrollState())) {
            Canvas(Modifier.width(width).height(176.dp).padding(vertical = 8.dp).pointerInput(rows) {
                detectTapGestures { index = (it.x / size.width * rows.size).toInt().coerceIn(rows.indices) }
            }) {
                val step = size.width / rows.size
                for (i in 0..4) {
                    val y = size.height * i / 4
                    drawLine(grid, Offset(0f, y), Offset(size.width, y))
                }
                val x = (index + .5f) * step
                drawLine(grid, Offset(x, 0f), Offset(x, size.height), 2.dp.toPx())
                fun plot(color: Color, amount: (MonthlyFlow) -> Double) {
                    val points = rows.mapIndexed { i, row ->
                        Offset((i + .5f) * step, size.height * (1 - amount(row) / max).toFloat())
                    }
                    points.zipWithNext().forEach { (a,b) -> drawLine(color, a, b, 2.dp.toPx()) }
                    points.forEachIndexed { i, point -> drawCircle(color, (if (i == index) 5 else 3).dp.toPx(), point) }
                }
                plot(green) { it.income }
                plot(rose) { it.expense }
            }
            Row(Modifier.width(width)) {
                rows.forEachIndexed { i, row ->
                    Box(Modifier.weight(1f).clickable { index = i }.padding(vertical = 6.dp), contentAlignment = Alignment.Center) {
                        Text("${tr("Tháng").first()}${row.month.monthValue}", style = MaterialTheme.typography.labelMedium)
                    }
                }
            }
        }
        Text("Tháng ${rows[index].month.monthValue} · Chạm để xem chi tiết")
        Text("${tr("Thu")} ${formatMoney(rows[index].income)}", color = green)
        Text("${tr("Chi")} ${formatMoney(rows[index].expense)}", color = rose)
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        FilterChip(expense, { expense = true }, { Text("Chi tiêu") })
        FilterChip(!expense, { expense = false }, { Text("Thu nhập") })
    }
    if (byYear != null) Distribution("Theo thành viên", report.members)
    Distribution("Theo ví", report.wallets)
    Distribution("Theo danh mục", report.categories)
    Panel {
        Text("Chi tiết từng tháng", style = MaterialTheme.typography.titleMedium)
        rows.forEach {
            Text("T${it.month.monthValue} · Còn lại ${formatMoney(it.income - it.expense)}")
            Text("Thu ${formatMoney(it.income)} · Chi ${formatMoney(it.expense)}", style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
private fun Distribution(title: String, items: List<Slice>) {
    Panel {
        Text(title, style = MaterialTheme.typography.titleMedium)
        if (items.isEmpty()) {
            Text("Chưa có dữ liệu trong kỳ.")
            return@Panel
        }
        val total = items.sumOf { it.amount }
        var selected by remember(items) { mutableIntStateOf(0) }
        fun color(i: Int) = Color.hsv((165f + 137.5f * i) % 360f, .75f, .83f)
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items.forEachIndexed { i, item ->
                Column(Modifier.width(84.dp).clickable { selected = i }, horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(Modifier.height(136.dp), contentAlignment = Alignment.BottomCenter) {
                        Box(Modifier.width(38.dp).fillMaxHeight((item.amount / items.first().amount).toFloat().coerceAtLeast(.01f))
                            .background(color(i)))
                    }
                    Text(item.name, maxLines = 2, style = MaterialTheme.typography.labelMedium)
                }
            }
        }
        Text(items[selected].name + " · " + formatMoney(items[selected].amount), color = color(selected))
        Canvas(Modifier.size(156.dp).align(Alignment.CenterHorizontally)) {
            var angle = -90f
            items.forEachIndexed { i, item ->
                val sweep = (360 * item.amount / total).toFloat()
                drawArc(color(i), angle, sweep, useCenter = true)
                angle += sweep
            }
        }
        items.forEachIndexed { i, item ->
            Row(Modifier.fillMaxWidth().clickable { selected = i }.padding(vertical = 5.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(12.dp).background(color(i)))
                Text(item.name, Modifier.weight(1f))
                Text(formatMoney(item.amount), style = MaterialTheme.typography.bodySmall)
                Text("%.1f%%".format(100 * item.amount / total))
            }
        }
    }
}
