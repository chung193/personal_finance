package com.example.wallet.ui.components

import android.content.Context
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.sp
import com.example.wallet.R
import com.example.wallet.core.CategoryIconOption
import com.example.wallet.core.CategoryIcons
import org.json.JSONObject

object FontAwesome {
    private var catalog: Map<String, String>? = null
    private val solid = FontFamily(Font(R.font.fa_solid))
    private val regular = FontFamily(Font(R.font.fa_regular))
    private val brands = FontFamily(Font(R.font.fa_brands))

    fun family(name: String) = when {
        name.startsWith("fa-brands-") -> brands
        name.startsWith("fa-regular-") -> regular
        else -> solid
    }

    fun glyphs(context: Context): Map<String, String> = catalog ?: run {
        val json = context.assets.open("fontawesome.json").bufferedReader().use { JSONObject(it.readText()) }
        json.keys().asSequence().associateWith { json.getString(it) }.also { catalog = it }
    }

    fun options(context: Context) = glyphs(context).keys.sorted().map {
        CategoryIconOption(it, it.substringAfter('-').substringAfter('-'), CategoryIcons.options.first().icon)
    }
}

@Composable
fun CategoryGlyph(
    name: String?,
    contentDescription: String? = null,
    modifier: Modifier = Modifier,
    tint: Color = LocalContentColor.current,
) {
    val glyph = if (name != null && name.startsWith("fa-")) FontAwesome.glyphs(LocalContext.current)[name] else null
    if (glyph != null && name != null) {
        Text(glyph, modifier, color = tint, fontFamily = FontAwesome.family(name),
            fontSize = 15.sp, lineHeight = 17.sp, maxLines = 1, textAlign = TextAlign.Center)
    } else {
        Icon(CategoryIcons.resolve(name), contentDescription, modifier, tint)
    }
}
