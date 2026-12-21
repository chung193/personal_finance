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
import com.example.wallet.data.local.AppearanceSettings
import com.example.wallet.data.local.contrastColor
import com.example.wallet.data.local.parseHexColor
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
    val chartColors: List<Color>,
    val isDark: Boolean,
)

private fun mix(start: Color, end: Color, fraction: Float): Color = Color(
    red = start.red + (end.red - start.red) * fraction,
    green = start.green + (end.green - start.green) * fraction,
    blue = start.blue + (end.blue - start.blue) * fraction,
    alpha = 1f,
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
    chartColors = ChartPalette,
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
    chartColors = ChartPalette,
    isDark = true,
)

val LocalWalletColors = staticCompositionLocalOf { LightSemanticColors }

object WalletThemeTokens {
    val colors: WalletSemanticColors
        @Composable get() = LocalWalletColors.current
}

@Composable
fun WalletTheme(
    themePreference: ThemePreference = ThemePreference.SYSTEM,
    appearance: AppearanceSettings = AppearanceSettings(),
    content: @Composable () -> Unit,
) {
    val darkTheme = when (themePreference) {
        ThemePreference.SYSTEM -> isSystemInDarkTheme()
        ThemePreference.LIGHT -> false
        ThemePreference.DARK -> true
    }
    val mode = if (darkTheme) AppearanceSettings.DARK else AppearanceSettings.LIGHT
    val values = appearance.colorsFor(mode)
    val fallback = if (darkTheme) {
        mapOf(
            "primary" to "#818CF8",
            "background" to "#0B0D12",
            "surface" to "#141821",
            "text" to "#F3F4F6",
            "income" to "#34D399",
            "expense" to "#FB7185",
        )
    } else {
        mapOf(
            "primary" to "#4F46E5",
            "background" to "#F6F7FB",
            "surface" to "#FFFFFF",
            "text" to "#111827",
            "income" to "#059669",
            "expense" to "#E11D48",
        )
    }
    fun color(key: String): Color = parseHexColor(values[key] ?: fallback[key], Color.Magenta)

    val primary = color("primary")
    val background = color("background")
    val surface = color("surface")
    val text = color("text")
    val income = color("income")
    val expense = color("expense")
    val chartColors = AppearanceSettings.CHART_KEYS.mapIndexed { index, key ->
        parseHexColor(values[key], ChartPalette[index % ChartPalette.size])
    }
    val softFraction = if (darkTheme) 0.84f else 0.88f

    val colorScheme = if (darkTheme) {
        darkColorScheme(
            primary = primary,
            onPrimary = contrastColor(values["primary"], Color.White),
            primaryContainer = mix(primary, surface, 0.82f),
            onPrimaryContainer = text,
            secondary = mix(text, surface, 0.32f),
            background = background,
            onBackground = text,
            surface = surface,
            onSurface = text,
            surfaceVariant = mix(surface, background, 0.55f),
            onSurfaceVariant = mix(text, surface, 0.38f),
            outline = mix(surface, text, 0.2f),
            outlineVariant = mix(surface, text, 0.12f),
            error = expense,
        )
    } else {
        lightColorScheme(
            primary = primary,
            onPrimary = contrastColor(values["primary"], Color.White),
            primaryContainer = mix(primary, surface, 0.88f),
            onPrimaryContainer = mix(text, surface, 0.2f),
            secondary = mix(text, surface, 0.38f),
            background = background,
            onBackground = text,
            surface = surface,
            onSurface = text,
            surfaceVariant = mix(surface, background, 0.55f),
            onSurfaceVariant = mix(text, surface, 0.38f),
            outline = mix(surface, text, 0.14f),
            outlineVariant = mix(surface, text, 0.09f),
            error = expense,
        )
    }
    val semanticColors = WalletSemanticColors(
        border = mix(surface, text, if (darkTheme) 0.2f else 0.12f),
        income = income,
        incomeSoft = mix(income, surface, softFraction),
        expense = expense,
        expenseSoft = mix(expense, surface, softFraction),
        transfer = if (darkTheme) TransferSkyDark else TransferSkyLight,
        transferSoft = mix(if (darkTheme) TransferSkyDark else TransferSkyLight, surface, softFraction),
        warning = if (darkTheme) WarningAmberDark else WarningAmberLight,
        warningSoft = mix(if (darkTheme) WarningAmberDark else WarningAmberLight, surface, softFraction),
        primarySoft = mix(primary, surface, 0.88f),
        heroCardBg = if (darkTheme) Color(0xFF1C2236) else Color(0xFF111827),
        heroCardContent = if (darkTheme) Color(0xFFF9FAFB) else Color.White,
        chartColors = chartColors,
        isDark = darkTheme,
    )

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
            typography = walletTypography(appearance.fontSize),
            content = content,
        )
    }
}
