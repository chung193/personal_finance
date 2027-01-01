package com.example.wallet.ui.screens.planning

import android.graphics.Movie
import android.graphics.Paint
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.example.wallet.R
import com.example.wallet.core.formatMoney
import com.example.wallet.data.analytics.AssistantTone
import com.example.wallet.data.analytics.FinanceAssistantReport
import java.util.Locale

private val assistantPositive = Color(0xff059669)
private val assistantWarning = Color(0xffe34a68)
private val assistantNeutral = Color(0xffd97706)

private fun toneColor(tone: AssistantTone): Color = when (tone) {
    AssistantTone.POSITIVE -> assistantPositive
    AssistantTone.WARNING -> assistantWarning
    AssistantTone.NEUTRAL -> assistantNeutral
}

@Suppress("DEPRECATION")
@Composable
private fun AssistantAvatar(modifier: Modifier = Modifier, size: Dp = 46.dp) {
    val context = LocalContext.current
    val movie = remember {
        runCatching {
            context.resources.openRawResource(R.drawable.assistant_avatar).use { Movie.decodeStream(it) }
        }.getOrNull()
    }
    val duration = movie?.duration()?.takeIf { it > 0 } ?: 0
    var frameTime by remember { mutableLongStateOf(0L) }
    if (movie != null && duration > 0) {
        LaunchedEffect(movie, duration) {
            while (true) {
                withFrameMillis { now -> frameTime = now % duration }
            }
        }
    }
    val paint = remember { Paint(Paint.ANTI_ALIAS_FLAG).apply { isFilterBitmap = true } }
    Box(
        modifier = modifier
            .size(size)
            .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f), CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        Canvas(Modifier.size(size * 0.82f)) {
            val gif = movie ?: return@Canvas
            val ratio = minOf(this.size.width / gif.width(), this.size.height / gif.height())
            scale(ratio, ratio, pivot = Offset.Zero) {
                drawIntoCanvas { canvas ->
                    gif.setTime(frameTime.toInt())
                    gif.draw(canvas.nativeCanvas, 0f, 0f, paint)
                }
            }
        }
    }
}

@Composable
internal fun FinanceAssistantCard(report: FinanceAssistantReport) {
    var expanded by remember { mutableStateOf(false) }
    if (!expanded) {
        Surface(
            modifier = Modifier.size(56.dp),
            shape = CircleShape,
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            onClick = { expanded = true },
        ) {
            Box(contentAlignment = Alignment.Center) {
                Text("🤖", style = MaterialTheme.typography.headlineMedium)
            }
        }
        return
    }

    Panel {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            AssistantAvatar(size = 46.dp)
            Column(Modifier.weight(1f)) {
                Text("Trợ lý tài chính cá nhân", style = MaterialTheme.typography.titleMedium)
                Text(
                    "Đánh giá thu chi · ${report.periodLabel}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            if (report.hasData) {
                val color = when {
                    report.score >= 65 -> assistantPositive
                    report.score >= 50 -> assistantNeutral
                    else -> assistantWarning
                }
                Box(
                    modifier = Modifier.size(54.dp).background(color.copy(alpha = 0.14f), CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            report.score.toString(),
                            style = MaterialTheme.typography.titleMedium,
                            color = color,
                            fontWeight = FontWeight.Bold,
                        )
                        Text("/100", style = MaterialTheme.typography.labelSmall, color = color)
                    }
                }
            }
            IconButton(onClick = { expanded = false }, modifier = Modifier.size(32.dp)) {
                Icon(
                    Icons.Rounded.Close,
                    contentDescription = tr("Thu gọn trợ lý tài chính cá nhân"),
                    modifier = Modifier.size(18.dp),
                )
            }
        }

        if (!report.hasData) {
            Text(report.summary, style = MaterialTheme.typography.bodyMedium)
            return@Panel
        }

        val scoreColor = when {
            report.score >= 65 -> assistantPositive
            report.score >= 50 -> assistantNeutral
            else -> assistantWarning
        }
        Row(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                report.grade,
                style = MaterialTheme.typography.labelLarge,
                color = scoreColor,
                modifier = Modifier
                    .background(scoreColor.copy(alpha = 0.12f), RoundedCornerShape(999.dp))
                    .padding(horizontal = 10.dp, vertical = 4.dp),
            )
            report.savingsRate?.let { rate ->
                Text(
                    "Tiết kiệm ${String.format(Locale.US, "%.0f", rate)}%",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        Text(report.summary, style = MaterialTheme.typography.bodyMedium)

        if (report.insights.isNotEmpty()) {
            HorizontalDivider()
            report.insights.forEach { insight ->
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(
                        modifier = Modifier
                            .padding(top = 6.dp)
                            .size(8.dp)
                            .background(toneColor(insight.tone), CircleShape),
                    )
                    Column(Modifier.weight(1f)) {
                        Text(insight.title, style = MaterialTheme.typography.titleSmall)
                        Text(
                            insight.detail,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }

        if (report.months.isNotEmpty()) {
            HorizontalDivider()
            Text("Đánh giá từng tháng", style = MaterialTheme.typography.titleSmall)
            report.months.forEach { month ->
                val color = toneColor(month.tone)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("Tháng ${month.month.monthValue}", style = MaterialTheme.typography.bodyMedium)
                        val savings = month.savingsRate?.let {
                            " · Tiết kiệm ${String.format(Locale.US, "%.0f", it)}%"
                        }.orEmpty()
                        Text(
                            "Thu ${formatMoney(month.income)} · Chi ${formatMoney(month.expense)}$savings",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Text(
                        month.label,
                        style = MaterialTheme.typography.labelLarge,
                        color = color,
                    )
                }
            }
        }
    }
}
