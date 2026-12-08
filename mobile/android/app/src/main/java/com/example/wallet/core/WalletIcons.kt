package com.example.wallet.core

import androidx.annotation.DrawableRes
import com.example.wallet.R

data class WalletIconOption(
    val fileName: String,
    val label: String,
    @param:DrawableRes val drawableRes: Int,
)

object WalletIcons {
    val options: List<WalletIconOption> = listOf(
        WalletIconOption("wallet.png", "Ví tiền", R.drawable.wallet_icon_wallet),
        WalletIconOption("pig.png", "Heo đất", R.drawable.wallet_icon_pig),
        WalletIconOption("credit_card.png", "Thẻ tín dụng", R.drawable.wallet_icon_credit_card),
        WalletIconOption("vietcom_logo.png", "Vietcombank", R.drawable.wallet_icon_vietcom_logo),
        WalletIconOption("tcb_logo.png", "Techcombank", R.drawable.wallet_icon_tcb_logo),
        WalletIconOption("mb_logo.png", "MB Bank", R.drawable.wallet_icon_mb_logo),
        WalletIconOption("vpbank-logo.png", "VPBank", R.drawable.wallet_icon_vpbank_logo),
        WalletIconOption("acb_logo.webp", "ACB", R.drawable.wallet_icon_acb_logo),
        WalletIconOption("bidv_logo.webp", "BIDV", R.drawable.wallet_icon_bidv_logo),
        WalletIconOption("tpbank_logo.webp", "TPBank", R.drawable.wallet_icon_tpbank_logo),
        WalletIconOption("vib_logo.png", "VIB", R.drawable.wallet_icon_vib_logo),
        WalletIconOption("shb_logo.png", "SHB", R.drawable.wallet_icon_shb_logo),
    )

    private val aliases = mapOf(
        "vp_logo" to "vpbank-logo",
    )

    private val lookup: Map<String, WalletIconOption> = buildMap {
        options.forEach { option ->
            put(option.fileName.lowercase(), option)
            put(option.fileName.substringBeforeLast('.').lowercase(), option)
        }
    }

    @DrawableRes
    fun resolveDrawable(iconName: String?): Int? {
        if (iconName.isNullOrBlank()) return null
        val base = iconName.substringBeforeLast('.').lowercase()
        val canonical = aliases[base] ?: base
        return lookup[canonical]?.drawableRes ?: lookup[iconName.lowercase()]?.drawableRes
    }
}
