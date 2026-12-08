package com.example.wallet.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import com.example.wallet.data.model.ThemePreference

@Immutable
data class WalletSemanticColors(
    val border: Color,
    val income: Color,
    val incomeSoft: Color,
    val expense: Color,
    val expenseSoft: Color,
    val transfer: Color,
    val transferSoft: Color,
    val warning: Color,
    val warningSoft: Color,
    val primarySoft: Color,
    val heroCardBg: Color,
    val heroCardContent: Color,
    val isDark: Boolean,
)

private val LightSemanticColors = WalletSemanticColors(
    border = LightBorder,
    income = IncomeGreenLight,
    incomeSoft = IncomeGreenSoftLight,
    expense = ExpenseRoseLight,
    expenseSoft = ExpenseRoseSoftLight,
    transfer = TransferSkyLight,
    transferSoft = TransferSkySoftLight,
    warning = WarningAmberLight,
    warningSoft = WarningAmberSoftLight,
    primarySoft = LightPrimarySoft,
    heroCardBg = Color(0xFF111827),
    heroCardContent = Color(0xFFFFFFFF),
    isDark = false,
)

private val DarkSemanticColors = WalletSemanticColors(
    border = DarkBorder,
    income = IncomeGreenDark,
    incomeSoft = IncomeGreenSoftDark,
    expense = ExpenseRoseDark,
    expenseSoft = ExpenseRoseSoftDark,
    transfer = TransferSkyDark,
    transferSoft = TransferSkySoftDark,
    warning = WarningAmberDark,
    warningSoft = WarningAmberSoftDark,
    primarySoft = DarkPrimarySoft,
    heroCardBg = Color(0xFF1C2236),
    heroCardContent = Color(0xFFF9FAFB),
    isDark = true,
)

val LocalWalletColors = staticCompositionLocalOf { LightSemanticColors }

private val DarkColorScheme = darkColorScheme(
    primary = DarkPrimary,
    onPrimary = Color(0xFF0F1328),
    primaryContainer = DarkPrimarySoft,
    onPrimaryContainer = Color(0xFFE0E7FF),
    secondary = DarkTextSecondary,
    background = DarkBackground,
    onBackground = DarkTextPrimary,
    surface = DarkSurface,
    onSurface = DarkTextPrimary,
    surfaceVariant = DarkSurfaceVariant,
    onSurfaceVariant = DarkTextSecondary,
    outline = DarkBorder,
    outlineVariant = DarkBorder,
    error = ExpenseRoseDark,
)

private val LightColorScheme = lightColorScheme(
    primary = LightPrimary,
    onPrimary = Color.White,
    primaryContainer = LightPrimarySoft,
    onPrimaryContainer = Color(0xFF312E81),
    secondary = LightTextSecondary,
    background = LightBackground,
    onBackground = LightTextPrimary,
    surface = LightSurface,
    onSurface = LightTextPrimary,
    surfaceVariant = LightSurfaceVariant,
    onSurfaceVariant = LightTextSecondary,
    outline = LightBorder,
    outlineVariant = LightBorder,
    error = ExpenseRoseLight,
)

object WalletThemeTokens {
    val colors: WalletSemanticColors
        @Composable get() = LocalWalletColors.current
}

@Composable
fun WalletTheme(
    themePreference: ThemePreference = ThemePreference.SYSTEM,
    content: @Composable () -> Unit,
) {
    val darkTheme = when (themePreference) {
        ThemePreference.SYSTEM -> isSystemInDarkTheme()
        ThemePreference.LIGHT -> false
        ThemePreference.DARK -> true
    }

    val colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme
    val semanticColors = if (darkTheme) DarkSemanticColors else LightSemanticColors

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window ?: return@SideEffect
            WindowCompat.getInsetsController(window, view).apply {
                isAppearanceLightStatusBars = !darkTheme
                isAppearanceLightNavigationBars = !darkTheme
            }
        }
    }

    CompositionLocalProvider(LocalWalletColors provides semanticColors) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = Typography,
            content = content,
        )
    }
}
