package com.example.wallet.data.local

import android.content.Context
import android.content.SharedPreferences
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.compose.ui.graphics.Color
import androidx.core.content.edit
import org.json.JSONObject
import java.io.File

/**
 * Appearance settings mirror the web app's "Personalize appearance" screen.
 * Values are stored locally on the device, just like localStorage on the web.
 */
data class AppearanceSettings(
    val fontSize: Int = DEFAULT_FONT_SIZE,
    val colors: Map<String, Map<String, String>> = emptyMap(),
    val logoPath: String = "",
    val faviconPath: String = "",
    val quickTransactionButton: Boolean = true,
) {
    fun colorsFor(mode: String): Map<String, String> = DEFAULT_COLORS[mode].orEmpty() + colors[mode].orEmpty()

    companion object {
        const val DEFAULT_FONT_SIZE = 16
        const val LIGHT = "light"
        const val DARK = "dark"

        val COLOR_KEYS = listOf(
            "primary" to "Màu nhấn",
            "background" to "Màu nền",
            "surface" to "Màu thẻ và bảng",
            "text" to "Màu chữ",
            "income" to "Màu khoản thu",
            "expense" to "Màu khoản chi",
            "chart1" to "Biểu đồ 1",
            "chart2" to "Biểu đồ 2",
            "chart3" to "Biểu đồ 3",
            "chart4" to "Biểu đồ 4",
            "chart5" to "Biểu đồ 5",
        )

        val CHART_KEYS = listOf("chart1", "chart2", "chart3", "chart4", "chart5")

        val DEFAULT_COLORS: Map<String, Map<String, String>> = mapOf(
            LIGHT to mapOf(
                "primary" to "#176B87",
                "background" to "#F7F9FB",
                "surface" to "#FFFFFF",
                "text" to "#18232C",
                "income" to "#16734A",
                "expense" to "#B93832",
                "chart1" to "#277DA1",
                "chart2" to "#25835A",
                "chart3" to "#C48926",
                "chart4" to "#B14F75",
                "chart5" to "#6957A5",
            ),
            DARK to mapOf(
                "primary" to "#50C0D5",
                "background" to "#101923",
                "surface" to "#1A2733",
                "text" to "#E8F0F5",
                "income" to "#55D69E",
                "expense" to "#FF8178",
                "chart1" to "#50C0D5",
                "chart2" to "#55D69E",
                "chart3" to "#F3C36B",
                "chart4" to "#F28DB0",
                "chart5" to "#B5A1FF",
            ),
        )
    }
}

fun parseHexColor(value: String?, fallback: Color): Color {
    if (value.isNullOrBlank()) return fallback
    val hex = value.trim().removePrefix("#")
    if (hex.length != 6) return fallback
    val rgb = hex.toLongOrNull(16) ?: return fallback
    return Color(
        red = ((rgb shr 16) and 0xFF) / 255f,
        green = ((rgb shr 8) and 0xFF) / 255f,
        blue = (rgb and 0xFF) / 255f,
        alpha = 1f,
    )
}

/** Readable foreground for a custom accent color, matching the web app's contrast helper. */
fun contrastColor(value: String?, fallback: Color): Color {
    if (value.isNullOrBlank()) return fallback
    val hex = value.trim().removePrefix("#")
    if (hex.length != 6) return fallback
    val rgb = hex.toLongOrNull(16) ?: return fallback
    fun channel(shift: Int): Double {
        val c = ((rgb shr shift) and 0xFF) / 255.0
        return if (c <= 0.04045) c / 12.92 else Math.pow((c + 0.055) / 1.055, 2.4)
    }
    val luminance = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0)
    return if (luminance > 0.42) Color(0xFF10202B) else Color.White
}

class AppearanceStore(context: Context) {
    private val appContext = context.applicationContext
    private val prefs: SharedPreferences =
        appContext.getSharedPreferences("wallet_appearance", Context.MODE_PRIVATE)
    private val imagesDir = File(appContext.filesDir, "appearance").apply { mkdirs() }

    fun load(): AppearanceSettings {
        val colors = runCatching {
            val root = JSONObject(prefs.getString("colors", null) ?: "{}")
            buildMap {
                for (mode in listOf(AppearanceSettings.LIGHT, AppearanceSettings.DARK)) {
                    val obj = root.optJSONObject(mode) ?: continue
                    put(mode, buildMap {
                        for (key in AppearanceSettings.COLOR_KEYS.map { it.first }) {
                            val value = obj.optString(key, "")
                            if (value.isNotBlank()) put(key, value)
                        }
                    })
                }
            }
        }.getOrDefault(emptyMap())
        return AppearanceSettings(
            fontSize = prefs.getInt("font_size", AppearanceSettings.DEFAULT_FONT_SIZE)
                .coerceIn(14, 20),
            colors = colors,
            logoPath = prefs.getString("logo_path", "").orEmpty()
                .takeIf { File(it).exists() }.orEmpty(),
            faviconPath = prefs.getString("favicon_path", "").orEmpty()
                .takeIf { File(it).exists() }.orEmpty(),
            quickTransactionButton = prefs.getBoolean("quick_transaction_button", true),
        )
    }

    fun save(settings: AppearanceSettings) {
        val colors = JSONObject()
        settings.colors.forEach { (mode, values) ->
            val modeObject = JSONObject()
            values.forEach { (key, value) -> modeObject.put(key, value) }
            colors.put(mode, modeObject)
        }
        prefs.edit {
            putInt("font_size", settings.fontSize.coerceIn(14, 20))
            putString("colors", colors.toString())
            putString("logo_path", settings.logoPath)
            putString("favicon_path", settings.faviconPath)
            putBoolean("quick_transaction_button", settings.quickTransactionButton)
        }
    }

    /**
     * Copies a picked image into app-private storage. The 512 KB limit matches the web app,
     * so appearance data stays small and survives restarts.
     */
    fun saveImage(uri: Uri, name: String): String? {
        val bytes = appContext.contentResolver.openInputStream(uri)?.use { it.readBytes() } ?: return null
        if (bytes.isEmpty() || bytes.size > 512 * 1024) return null
        val mimeType = appContext.contentResolver.getType(uri)
        val extension = when (mimeType) {
            "image/png" -> ".png"
            "image/webp" -> ".webp"
            "image/x-icon", "image/vnd.microsoft.icon" -> ".ico"
            else -> ".jpg"
        }
        val isIco = extension == ".ico"
        if (!isIco && BitmapFactory.decodeByteArray(bytes, 0, bytes.size) == null) return null
        val file = File(imagesDir, "$name$extension")
        file.writeBytes(bytes)
        return file.absolutePath
    }

    fun deleteImage(path: String) {
        if (path.isBlank()) return
        runCatching { File(path).delete() }
    }
}
