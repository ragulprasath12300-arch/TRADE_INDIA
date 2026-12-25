package com.example.myapplication

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class MarketQuote(
    val symbol: String,
    val name: String,
    val price: Double,
    val changePercent: Double? = null,
    val currency: String = "USD"
)

data class MarketSnapshot(
    val crypto: List<MarketQuote> = emptyList(),
    val stocks: List<MarketQuote> = emptyList(),
    val stockMessage: String = "Checking stock API",
    val cryptoAvailable: Boolean = false
)

object MarketData {
    private val coins = listOf("BTC-USD" to "Bitcoin", "ETH-USD" to "Ethereum", "SOL-USD" to "Solana")
    private fun getJson(address: String): JSONObject {
        val connection = URL(address).openConnection() as HttpURLConnection
        connection.connectTimeout = 8000
        connection.readTimeout = 8000
        connection.setRequestProperty("Accept", "application/json")
        connection.setRequestProperty("User-Agent", "TradeIntelligenceIndia/1.0")
        return try {
            val stream = if (connection.responseCode in 200..299) connection.inputStream else connection.errorStream
            val body = stream?.bufferedReader()?.use { it.readText() } ?: error("Empty response")
            JSONObject(body)
        } finally {
            connection.disconnect()
        }
    }

    suspend fun load(): MarketSnapshot = withContext(Dispatchers.IO) {
        coroutineScope {
            val cryptoJob = async {
                coins.map { (symbol, name) ->
                    async {
                        runCatching {
                            val json = getJson("https://api.exchange.coinbase.com/products/" + symbol + "/ticker")
                            val price = json.getString("price").toDouble()
                            require(price.isFinite() && price > 0)
                            MarketQuote(symbol, name, price)
                        }.getOrNull()
                    }
                }.awaitAll().filterNotNull()
            }
            val stockJob = async {
                runCatching {
                    val json = getJson("https://tradeindia-seven.vercel.app/api/market")
                    if (json.optString("status") != "LIVE") {
                        emptyList<MarketQuote>() to json.optString("message", "Stock API unavailable")
                    } else {
                        val array = json.getJSONArray("data")
                        val quotes = (0 until array.length()).mapNotNull { index ->
                            val item = array.optJSONObject(index) ?: return@mapNotNull null
                            val price = item.optDouble("ltp")
                            if (!price.isFinite() || price <= 0) return@mapNotNull null
                            MarketQuote(item.optString("symbol"), item.optString("name"), price,
                                if (item.isNull("changePercent")) null else item.optDouble("changePercent"), "INR")
                        }
                        quotes to "Upstox quotes received"
                    }
                }.getOrElse { emptyList<MarketQuote>() to "Stock API unavailable. Check your connection." }
            }
            val crypto = cryptoJob.await()
            val (stocks, message) = stockJob.await()
            MarketSnapshot(crypto, stocks, message, crypto.isNotEmpty())
        }
    }
}
