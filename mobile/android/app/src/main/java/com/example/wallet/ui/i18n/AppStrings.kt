package com.example.wallet.ui.i18n

import androidx.compose.material3.LocalTextStyle
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.TextUnit
import com.example.wallet.data.model.AppLanguage

val LocalAppLanguage = staticCompositionLocalOf { AppLanguage.VI }

private const val PLACEHOLDER_OPEN = '\u27E6'
private val PLACEHOLDER_REGEX = Regex("\\u27E6(\\d+)\\u27E7")

object AppStrings {
    private data class TranslationTemplate(
        val literalLength: Int,
        val translation: String,
        val pattern: Regex,
        val captureToPlaceholder: List<Int>,
        val prefix: Char?,
    ) {
        fun translate(text: String, language: AppLanguage, depth: Int): String? {
            val match = pattern.matchEntire(text) ?: return null
            val values = captureToPlaceholder.mapIndexed { groupIndex, placeholderIndex ->
                val captured = match.groupValues[groupIndex + 1]
                placeholderIndex to
                    if (depth >= MAX_DEPTH) captured else translateInternal(captured, language, depth + 1)
            }.toMap()
            return renderTemplate(translation, values)
        }
    }

    private const val MAX_DEPTH = 4

    private val templates: List<TranslationTemplate> by lazy {
        englishTemplates.map { (source, translation) ->
            buildTemplate(source, translation)
        }
    }

    private val templatesByFirstChar: Map<Char, List<TranslationTemplate>> by lazy {
        templates
            .filter { it.prefix != null }
            .sortedByDescending { it.literalLength }
            .groupBy { it.prefix!! }
    }

    private val templatesWithoutPrefix: List<TranslationTemplate> by lazy {
        templates
            .filter { it.prefix == null }
            .sortedByDescending { it.literalLength }
    }

    internal val exactCount: Int get() = englishExact.size
    internal val templateCount: Int get() = templates.size

    fun translate(text: String, language: AppLanguage): String {
        if (language == AppLanguage.VI || text.isEmpty()) return text
        return translateInternal(text, language, 0)
    }

    private fun translateInternal(text: String, language: AppLanguage, depth: Int): String {
        if (language == AppLanguage.VI || text.isEmpty()) return text
        englishExact[text]?.let { return it }
        if (depth >= MAX_DEPTH) return text
        for (template in templatesByFirstChar[text.first()].orEmpty()) {
            template.translate(text, language, depth)?.let { return it }
        }
        for (template in templatesWithoutPrefix) {
            val translated = template.translate(text, language, depth)
            if (translated != null) return translated
        }
        return text
    }

    private fun buildTemplate(source: String, translation: String): TranslationTemplate {
        val matches = PLACEHOLDER_REGEX.findAll(source).toList()
        val pattern = buildString {
            append('^')
            var cursor = 0
            matches.forEach { match ->
                if (match.range.first > cursor) {
                    append(Regex.escape(source.substring(cursor, match.range.first)))
                }
                append("(.*?)")
                cursor = match.range.last + 1
            }
            if (cursor < source.length) append(Regex.escape(source.substring(cursor)))
            append('$')
        }
        val prefix = if (source.isNotEmpty() && source.first() != PLACEHOLDER_OPEN) source.first() else null
        return TranslationTemplate(
            literalLength = source.length - matches.sumOf { it.value.length },
            translation = translation,
            pattern = Regex(pattern, RegexOption.DOT_MATCHES_ALL),
            captureToPlaceholder = matches.map { it.groupValues[1].toInt() },
            prefix = prefix,
        )
    }

    private fun renderTemplate(template: String, values: Map<Int, String>): String {
        if (!template.contains(PLACEHOLDER_OPEN)) return template
        return PLACEHOLDER_REGEX.replace(template) { match ->
            values[match.groupValues[1].toInt()] ?: match.value
        }
    }
}

@Composable
fun tr(text: String): String {
    val language = LocalAppLanguage.current
    return remember(text, language) { AppStrings.translate(text, language) }
}

@Composable
fun Text(
    text: String,
    modifier: Modifier = Modifier,
    color: Color = Color.Unspecified,
    fontSize: TextUnit = TextUnit.Unspecified,
    fontStyle: FontStyle? = null,
    fontWeight: FontWeight? = null,
    fontFamily: FontFamily? = null,
    letterSpacing: TextUnit = TextUnit.Unspecified,
    textDecoration: TextDecoration? = null,
    textAlign: TextAlign? = null,
    lineHeight: TextUnit = TextUnit.Unspecified,
    overflow: TextOverflow = TextOverflow.Clip,
    softWrap: Boolean = true,
    maxLines: Int = Int.MAX_VALUE,
    minLines: Int = 1,
    onTextLayout: ((TextLayoutResult) -> Unit)? = null,
    style: TextStyle = LocalTextStyle.current,
) {
    val translated = tr(text)
    androidx.compose.material3.Text(
        text = translated,
        modifier = modifier,
        color = color,
        fontSize = fontSize,
        fontStyle = fontStyle,
        fontWeight = fontWeight,
        fontFamily = fontFamily,
        letterSpacing = letterSpacing,
        textDecoration = textDecoration,
        textAlign = textAlign,
        lineHeight = lineHeight,
        overflow = overflow,
        softWrap = softWrap,
        maxLines = maxLines,
        minLines = minLines,
        onTextLayout = onTextLayout,
        style = style,
    )
}
