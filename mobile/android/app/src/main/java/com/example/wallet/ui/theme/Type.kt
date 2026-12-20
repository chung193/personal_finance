package com.example.wallet.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

private val BaseTypography = Typography(
    displaySmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 30.sp,
        lineHeight = 36.sp,
        letterSpacing = (-0.5).sp,
        fontFeatureSettings = "tnum",
    ),
    headlineMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 24.sp,
        lineHeight = 30.sp,
        letterSpacing = (-0.3).sp,
    ),
    headlineSmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 20.sp,
        lineHeight = 26.sp,
        letterSpacing = (-0.2).sp,
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 18.sp,
        lineHeight = 24.sp,
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 15.sp,
        lineHeight = 21.sp,
    ),
    bodyLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 15.sp,
        lineHeight = 22.sp,
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 13.5.sp,
        lineHeight = 19.sp,
    ),
    bodySmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 12.sp,
        lineHeight = 16.sp,
    ),
    labelLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 13.5.sp,
        lineHeight = 18.sp,
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp,
    ),
    labelSmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 14.sp,
    ),
)

/** The base type scale used by previews and by the default 16px text size. */
val Typography = BaseTypography

/**
 * Applies the appearance text-size preference (14-20px) to every Material style,
 * matching the web app where the root font size drives all rem-based text.
 */
fun walletTypography(preferredFontSize: Int): Typography {
    val scale = preferredFontSize.coerceIn(14, 20) / 16f
    fun TextStyle.scaled(): TextStyle = copy(
        fontSize = this.fontSize * scale,
        lineHeight = this.lineHeight * scale,
    )
    return Typography(
        displayLarge = BaseTypography.displayLarge.scaled(),
        displayMedium = BaseTypography.displayMedium.scaled(),
        displaySmall = BaseTypography.displaySmall.scaled(),
        headlineLarge = BaseTypography.headlineLarge.scaled(),
        headlineMedium = BaseTypography.headlineMedium.scaled(),
        headlineSmall = BaseTypography.headlineSmall.scaled(),
        titleLarge = BaseTypography.titleLarge.scaled(),
        titleMedium = BaseTypography.titleMedium.scaled(),
        titleSmall = BaseTypography.titleSmall.scaled(),
        bodyLarge = BaseTypography.bodyLarge.scaled(),
        bodyMedium = BaseTypography.bodyMedium.scaled(),
        bodySmall = BaseTypography.bodySmall.scaled(),
        labelLarge = BaseTypography.labelLarge.scaled(),
        labelMedium = BaseTypography.labelMedium.scaled(),
        labelSmall = BaseTypography.labelSmall.scaled(),
    )
}
