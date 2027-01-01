package com.example.wallet.ui.components

import android.graphics.BitmapFactory
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import com.example.wallet.R
import com.example.wallet.ui.theme.WalletThemeTokens

private const val LOGO_ASPECT_RATIO = 4782f / 1101f

/**
 * Brand logo matching the web [FinanceLogo]: a custom uploaded image wins; otherwise the
 * gradient mark comes from the theme-specific PNG and the lettering follows the current text
 * color so it stays readable on both light and dark surfaces.
 */
@Composable
fun FinanceLogo(
    modifier: Modifier = Modifier,
    logoPath: String = "",
    contentDescription: String = "Finance",
) {
    val customLogo = remember(logoPath) {
        if (logoPath.isBlank()) null else runCatching {
            BitmapFactory.decodeFile(logoPath)?.asImageBitmap()
        }.getOrNull()
    }
    val sized = modifier.aspectRatio(LOGO_ASPECT_RATIO)

    if (customLogo != null) {
        Image(
            bitmap = customLogo,
            contentDescription = contentDescription,
            contentScale = ContentScale.Fit,
            modifier = sized,
        )
        return
    }

    val logo = painterResource(
        if (WalletThemeTokens.colors.isDark) R.drawable.logo_dark else R.drawable.logo_light,
    )
    val letteringColor = LocalContentColor.current
    Canvas(
        modifier = sized.semantics { this.contentDescription = contentDescription },
    ) {
        val split = size.width * 0.27f
        clipRect(left = 0f, top = 0f, right = split, bottom = size.height) {
            with(logo) { draw(size) }
        }
        clipRect(left = split, top = 0f, right = size.width, bottom = size.height) {
            with(logo) {
                draw(
                    size = size,
                    colorFilter = ColorFilter.tint(letteringColor, BlendMode.SrcIn),
                )
            }
        }
    }
}
