package com.example.wallet.ui.screens.about

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.theme.WalletThemeTokens

internal enum class AboutTone { PRIMARY, INCOME, EXPENSE, TRANSFER, WARNING }

internal data class AboutAccent(
    val tint: Color,
    val soft: Color,
)

@Composable
internal fun AboutTone.accent(): AboutAccent {
    val semantic = WalletThemeTokens.colors
    return when (this) {
        AboutTone.PRIMARY -> AboutAccent(MaterialTheme.colorScheme.primary, semantic.primarySoft)
        AboutTone.INCOME -> AboutAccent(semantic.income, semantic.incomeSoft)
        AboutTone.EXPENSE -> AboutAccent(semantic.expense, semantic.expenseSoft)
        AboutTone.TRANSFER -> AboutAccent(semantic.transfer, semantic.transferSoft)
        AboutTone.WARNING -> AboutAccent(semantic.warning, semantic.warningSoft)
    }
}

@Composable
internal fun AboutHeroCard(
    icon: ImageVector,
    eyebrow: String,
    title: String,
    description: String,
    note: String? = null,
    footer: @Composable () -> Unit = {},
) {
    val semantic = WalletThemeTokens.colors
    MinimalCard(
        modifier = Modifier.fillMaxWidth(),
        containerColor = semantic.primarySoft,
        borderColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.25f),
        cornerRadius = 22.dp,
    ) {
        Surface(
            modifier = Modifier.size(48.dp),
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.primary,
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier.size(25.dp),
                )
            }
        }
        Spacer(Modifier.height(14.dp))
        Text(
            text = eyebrow.uppercase(),
            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
            color = MaterialTheme.colorScheme.primary,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = title,
            style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
        )
        Spacer(Modifier.height(6.dp))
        Text(
            text = description,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        if (!note.isNullOrBlank()) {
            Spacer(Modifier.height(10.dp))
            Surface(
                shape = RoundedCornerShape(10.dp),
                color = MaterialTheme.colorScheme.surface.copy(alpha = 0.72f),
            ) {
                Text(
                    text = note,
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                )
            }
        }
        footer()
    }
}

@Composable
internal fun AboutFeaturePill(
    text: String,
    accent: AboutAccent,
) {
    Surface(
        shape = CircleShape,
        color = accent.soft,
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelSmall,
            color = accent.tint,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
        )
    }
}
