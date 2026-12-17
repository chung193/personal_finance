package com.example.wallet.data.market

import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.LocalDate

data class MarketAsset(
    val id: String,
    val name: String,
    val code: String,
    val unit: String,
    val isMetal: Boolean = false,
)

data class MarketQuote(val priceVnd: Double, val asOf: String)
data class MarketPoint(val date: LocalDate, val priceVnd: Double)

object MarketDataRepository {
    val assets = listOf(
        MarketAsset("gold", "Vàng thế giới", "XAU", "gram", true),
        MarketAsset("silver", "Bạc thế giới", "XAG", "gram", true),
        MarketAsset("usd", "Đô la Mỹ", "USD", "USD"),
        MarketAsset("eur", "Euro", "EUR", "EUR"),
        MarketAsset("jpy", "Yên Nhật", "JPY", "JPY"),
        MarketAsset("cny", "Nhân dân tệ", "CNY", "CNY"),
        MarketAsset("aud", "Đô la Úc", "AUD", "AUD"),
        MarketAsset("sgd", "Đô la Singapore", "SGD", "SGD"),
    )

    fun fetchLatest(): Map<String, MarketQuote> {
        val fx = getJsonArray("https://api.frankfurter.dev/v2/rates?base=USD&quotes=VND,EUR,JPY,CNY,AUD,SGD")
        val usdToVnd = fxRate(fx, "VND") ?: error("Nguồn tỷ giá chưa có USD/VND.")
        val usdQuotes = rateRows(fx)
        val latestFxDate = usdQuotes.firstOrNull()?.first ?: LocalDate.now()

        val quotes = mutableMapOf<String, MarketQuote>()
        quotes["usd"] = MarketQuote(usdToVnd, latestFxDate.toString())
        listOf("EUR", "JPY", "CNY", "AUD", "SGD").forEach { currency ->
            val currencyPerUsd = fxRate(fx, currency)
            if (currencyPerUsd != null && currencyPerUsd > 0.0) {
                quotes[currency.lowercase()] = MarketQuote(usdToVnd / currencyPerUsd, latestFxDate.toString())
            }
        }

        val metals = getJson("https://alyawmgold.com/api/v1/spot/latest?country=USD")
            .optJSONObject("metals")
        val recordedAt = metals?.optJSONObject("gold")?.optString("quoteRecordedAtUtc")
            ?.takeIf(String::isNotBlank) ?: latestFxDate.toString()
        listOf("gold" to "gold", "silver" to "silver").forEach { (id, key) ->
            val priceUsdPerGram = metals?.optJSONObject(key)
                ?.optJSONObject("units")?.optDouble("gram")?.takeIf { it.isFinite() && it > 0.0 }
            if (priceUsdPerGram != null) quotes[id] = MarketQuote(priceUsdPerGram * usdToVnd, recordedAt)
        }
        return quotes
    }

    fun fetchHistory(asset: MarketAsset, days: Int): List<MarketPoint> {
        val to = LocalDate.now()
        val from = to.minusDays((days - 1).toLong())
        return if (asset.isMetal) fetchMetalHistory(asset, from, to) else fetchCurrencyHistory(asset, from, to)
    }

    private fun fetchCurrencyHistory(asset: MarketAsset, from: LocalDate, to: LocalDate): List<MarketPoint> {
        val json = getJsonArray(
            "https://api.frankfurter.dev/v2/rates?base=${asset.code}&quotes=VND&from=$from&to=$to",
        )
        return rateRows(json).map { (date, rate) -> MarketPoint(date, rate) }
    }

    private fun fetchMetalHistory(asset: MarketAsset, from: LocalDate, to: LocalDate): List<MarketPoint> {
        val metal = if (asset.id == "gold") "XAU" else "XAG"
        val history = getJson(
            "https://alyawmgold.com/api/v1/history?metal=$metal&interval=daily&from=$from&to=$to&limit=40",
        ).optJSONArray("data") ?: JSONArray()
        val fx = getJsonArray(
            "https://api.frankfurter.dev/v2/rates?base=USD&quotes=VND&from=$from&to=$to",
        )
        val fxByDate = rateRows(fx).toMap()
        val fxEntries = fxByDate.toSortedMap()
        val ounceToGram = 31.1034768
        return buildList {
            for (index in 0 until history.length()) {
                val row = history.optJSONObject(index) ?: continue
                val date = runCatching { LocalDate.parse(row.optString("date")) }.getOrNull() ?: continue
                val usdPerOunce = row.optDouble("average").takeIf { it.isFinite() && it > 0.0 } ?: continue
                val vndPerUsd = fxByDate[date] ?: fxEntries.entries.lastOrNull { !it.key.isAfter(date) }?.value ?: continue
                add(MarketPoint(date, usdPerOunce / ounceToGram * vndPerUsd))
            }
        }.sortedBy { it.date }
    }

    private fun fxRate(rows: JSONArray, quote: String): Double? = (0 until rows.length())
        .asSequence()
        .mapNotNull { rows.optJSONObject(it) }
        .firstOrNull { it.optString("quote").equals(quote, ignoreCase = true) }
        ?.optDouble("rate")
        ?.takeIf { it.isFinite() && it > 0.0 }

    private fun rateRows(rows: JSONArray): List<Pair<LocalDate, Double>> {
        return buildList {
            for (index in 0 until rows.length()) {
                val row = rows.optJSONObject(index) ?: continue
                val date = runCatching { LocalDate.parse(row.optString("date")) }.getOrNull() ?: continue
                val rate = row.optDouble("rate").takeIf { it.isFinite() && it > 0.0 } ?: continue
                add(date to rate)
            }
        }.sortedBy { it.first }
    }

    private fun getJson(address: String): JSONObject {
        val connection = (URL(address).openConnection() as HttpURLConnection).apply {
            connectTimeout = 8_000
            readTimeout = 8_000
            setRequestProperty("Accept", "application/json")
            setRequestProperty("User-Agent", "Wallet-Android/market-assets")
        }
        return try {
            if (connection.responseCode !in 200..299) error("Nguồn dữ liệu trả về HTTP ${connection.responseCode}.")
            JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
        } finally {
            connection.disconnect()
        }
    }

    private fun getJsonArray(address: String): JSONArray {
        val connection = (URL(address).openConnection() as HttpURLConnection).apply {
            connectTimeout = 8_000
            readTimeout = 8_000
            setRequestProperty("Accept", "application/json")
            setRequestProperty("User-Agent", "Wallet-Android/market-assets")
        }
        return try {
            if (connection.responseCode !in 200..299) error("Nguồn dữ liệu trả về HTTP ${connection.responseCode}.")
            JSONArray(connection.inputStream.bufferedReader().use { it.readText() })
        } finally {
            connection.disconnect()
        }
    }
}
