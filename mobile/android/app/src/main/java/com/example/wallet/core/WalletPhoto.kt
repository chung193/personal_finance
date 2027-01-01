package com.example.wallet.core

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.ThumbnailUtils
import android.net.Uri
import android.util.Base64
import androidx.compose.ui.graphics.asImageBitmap
import java.io.ByteArrayOutputStream

object WalletPhoto {
    const val prefix = "data:image/jpeg;base64,"

    fun create(resolver: ContentResolver, uri: Uri): String {
        val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) }
        require(options.outWidth > 0 && options.outHeight > 0)
        options.inJustDecodeBounds = false
        while (maxOf(options.outWidth, options.outHeight) / options.inSampleSize.coerceAtLeast(1) > 768) {
            options.inSampleSize = options.inSampleSize.coerceAtLeast(1) * 2
        }
        val bitmap = requireNotNull(resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) })
        val thumbnail = ThumbnailUtils.extractThumbnail(bitmap, 96, 96)
        val bytes = ByteArrayOutputStream()
        check(thumbnail.compress(Bitmap.CompressFormat.JPEG, 82, bytes))
        return prefix + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP)
    }

    fun decode(value: String?) = if (value == null || value.length > 24000 || !value.startsWith(prefix)) null else runCatching {
        val bytes = Base64.decode(value.removePrefix(prefix), Base64.DEFAULT)
        val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)
        require(options.outWidth == 96 && options.outHeight == 96)
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size)?.asImageBitmap()
    }.getOrNull()
}
