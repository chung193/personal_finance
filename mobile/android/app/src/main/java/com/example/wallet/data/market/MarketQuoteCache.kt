package com.example.wallet.data.market

import android.content.Context
import org.json.JSONObject

object MarketQuoteCache {
    fun load(context: Context): Map<String, MarketQuote> {
        val raw = context.getSharedPreferences("wallet_market_quotes", Context.MODE_PRIVATE)
            .getString("latest_v1", null) ?: return emptyMap()
        return runCatching {
            val json = JSONObject(raw)
            MarketDataRepository.assets.mapNotNull { asset ->
                val value = json.optJSONObject(asset.id) ?: return@mapNotNull null
                val price = value.optDouble("price", 0.0)
                if (!price.isFinite() || price <= 0.0) null
                else asset.id to MarketQuote(price, value.optString("asOf"))
            }.toMap()
        }.getOrDefault(emptyMap())
    }

    fun save(context: Context, quotes: Map<String, MarketQuote>) {
        val json = JSONObject()
        quotes.forEach { (id, quote) ->
            json.put(id, JSONObject().put("price", quote.priceVnd).put("asOf", quote.asOf))
        }
        context.getSharedPreferences("wallet_market_quotes", Context.MODE_PRIVATE)
            .edit()
            .putString("latest_v1", json.toString())
            .apply()
    }
}
