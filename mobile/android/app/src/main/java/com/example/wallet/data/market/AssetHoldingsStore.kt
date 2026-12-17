package com.example.wallet.data.market

import android.content.Context
import org.json.JSONObject

object AssetHoldingsStore {
    fun load(context: Context, userId: Long): Map<String, Double> {
        val raw = context.getSharedPreferences("wallet_assets", Context.MODE_PRIVATE)
            .getString("holdings_$userId", null) ?: return emptyMap()
        return runCatching {
            val json = JSONObject(raw)
            MarketDataRepository.assets.mapNotNull { asset ->
                val amount = json.optDouble(asset.id, 0.0)
                if (amount.isFinite() && amount > 0.0) asset.id to amount else null
            }.toMap()
        }.getOrDefault(emptyMap())
    }

    fun save(context: Context, userId: Long, holdings: Map<String, Double>) {
        val json = JSONObject()
        MarketDataRepository.assets.forEach { asset ->
            holdings[asset.id]?.takeIf { it.isFinite() && it > 0.0 }?.let { json.put(asset.id, it) }
        }
        context.getSharedPreferences("wallet_assets", Context.MODE_PRIVATE)
            .edit()
            .putString("holdings_$userId", json.toString())
            .apply()
    }
}
