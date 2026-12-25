package com.example.myapplication

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import java.text.NumberFormat
import java.util.Locale

private val Background = Color(0xFF08111F)
private val Panel = Color(0xFF111E30)
private val PanelLight = Color(0xFF192A40)
private val Mint = Color(0xFF38D9A2)
private val Muted = Color(0xFF9AAEC5)
private val Ink = Color(0xFFEDF3FB)
private val Scheme = darkColorScheme(
    primary = Mint, onPrimary = Background, background = Background, onBackground = Ink,
    surface = Panel, onSurface = Ink, surfaceVariant = PanelLight, onSurfaceVariant = Muted
)

class MainActivity : ComponentActivity() {
    private var foreground by mutableStateOf(false)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val prefs = getSharedPreferences("trade", MODE_PRIVATE)
        setContent {
            MaterialTheme(colorScheme = Scheme) {
                TradeApp(foreground, prefs.getStringSet("watchlist", setOf("BTC-USD", "RELIANCE"))!!.toSet()) {
                    prefs.edit().putStringSet("watchlist", it).apply()
                }
            }
        }
    }

    override fun onStart() {
        super.onStart()
        foreground = true
    }

    override fun onStop() {
        foreground = false
        super.onStop()
    }
}

private enum class Screen(val label: String) {
    DASHBOARD("Dashboard"), MARKET("Markets"), WATCHLIST("Watchlist"), TOOLS("Tools")
}

@Composable
private fun TradeApp(foreground: Boolean, initialWatchlist: Set<String>, saveWatchlist: (Set<String>) -> Unit) {
    var screen by remember { mutableStateOf(Screen.DASHBOARD) }
    var snapshot by remember { mutableStateOf(MarketSnapshot()) }
    var watchlist by remember { mutableStateOf(initialWatchlist) }
    var refresh by remember { mutableIntStateOf(0) }
    var loading by remember { mutableStateOf(false) }

    LaunchedEffect(foreground, refresh) {
        if (foreground) {
            while (isActive) {
                loading = true
                snapshot = MarketData.load()
                loading = false
                delay(20000)
            }
        }
    }
    fun toggle(symbol: String) {
        watchlist = if (symbol in watchlist) watchlist - symbol else watchlist + symbol
        saveWatchlist(watchlist)
    }
    Scaffold(
        containerColor = Background,
        topBar = {
            Row(
                Modifier.fillMaxWidth().background(Background).statusBarsPadding().padding(horizontal = 18.dp, vertical = 14.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(Modifier.size(42.dp).background(PanelLight, RoundedCornerShape(12.dp)), contentAlignment = Alignment.Center) {
                    BrandMark()
                }
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text("TRADE INTELLIGENCE", color = Ink, fontSize = 16.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                    Text("INDIA  •  MARKET RESEARCH", color = Mint, fontSize = 10.sp, letterSpacing = 1.2.sp)
                }
                TextButton(onClick = { refresh++ }, enabled = !loading) {
                    Text(if (loading) "Syncing" else "Refresh", color = Mint)
                }
            }
        },
        bottomBar = {
            NavigationBar(containerColor = Panel, tonalElevation = 0.dp) {
                Screen.entries.forEach { destination ->
                    NavigationBarItem(
                        selected = screen == destination, onClick = { screen = destination },
                        icon = { NavMark(destination, screen == destination) },
                        label = { Text(destination.label, fontSize = 11.sp) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = Mint, selectedTextColor = Mint,
                            unselectedIconColor = Muted, unselectedTextColor = Muted,
                            indicatorColor = PanelLight
                        )
                    )
                }
            }
        }
    ) { padding ->
        when (screen) {
            Screen.DASHBOARD -> LazyColumn(
                Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(18.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                item {
                    Text("Market overview", color = Ink, fontSize = 29.sp, fontWeight = FontWeight.Bold)
                    Text("Your market dashboard", color = Muted, fontSize = 14.sp)
                }
                item {
                    Surface(color = PanelLight, shape = RoundedCornerShape(18.dp)) {
                        Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("INDIAN EQUITIES", color = Mint, fontSize = 11.sp, letterSpacing = 1.5.sp, fontWeight = FontWeight.Bold)
                            Text("NSE & BSE markets", color = Ink, fontSize = 23.sp, fontWeight = FontWeight.Bold)
                            Text(snapshot.stockMessage, color = Muted, fontSize = 13.sp)
                            TextButton(onClick = { screen = Screen.MARKET }) { Text("Open market watch  →", color = Mint) }
                        }
                    }
                }
                item { SectionTitle("Crypto prices", if (snapshot.cryptoAvailable) "Coinbase · USD · refreshes every 20 seconds" else "Coinbase · Waiting for connection") }
                if (snapshot.crypto.isEmpty()) item { Notice("Crypto prices are unavailable. Check your internet connection or refresh.") }
                items(snapshot.crypto, key = { it.symbol }) { quote ->
                    QuoteCard(quote, quote.symbol in watchlist) { toggle(quote.symbol) }
                }
                if (snapshot.stocks.isNotEmpty()) {
                    item { SectionTitle("Indian market quotes", "Upstox · INR") }
                    items(snapshot.stocks.filter { it.symbol in setOf("NIFTY", "SENSEX", "BANKNIFTY") }, key = { it.symbol }) { quote ->
                        QuoteCard(quote, quote.symbol in watchlist) { toggle(quote.symbol) }
                    }
                }
            }
            Screen.MARKET -> LazyColumn(
                Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(18.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                item { SectionTitle("Market watch", "Indian indices and equities") }
                item { Notice("TradingView · Exchange data may be delayed") }
                item { TradingViewMarket() }
                item { SectionTitle("Stock API quotes", snapshot.stockMessage) }
                if (snapshot.stocks.isEmpty()) item {
                    Notice("The stock API requires an Upstox Analytics Token configured on the website server.")
                }
                items(snapshot.stocks, key = { it.symbol }) { quote ->
                    QuoteCard(quote, quote.symbol in watchlist) { toggle(quote.symbol) }
                }
                item { SectionTitle("Crypto market", "Coinbase · USD") }
                items(snapshot.crypto, key = { it.symbol }) { quote ->
                    QuoteCard(quote, quote.symbol in watchlist) { toggle(quote.symbol) }
                }
            }
            Screen.WATCHLIST -> {
                val quotes = (snapshot.stocks + snapshot.crypto).filter { it.symbol in watchlist }
                LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(18.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    item { SectionTitle("My watchlist", "Saved on this device") }
                    if (watchlist.isEmpty()) item { Notice("Add a market quote using the star button.") }
                    items(quotes, key = { it.symbol }) { quote -> QuoteCard(quote, true) { toggle(quote.symbol) } }
                    items((watchlist - quotes.map { it.symbol }.toSet()).toList()) { symbol ->
                        Notice(symbol + " · Quote unavailable")
                        TextButton(onClick = { toggle(symbol) }) { Text("Remove " + symbol) }
                    }
                }
            }
            Screen.TOOLS -> RiskTools(Modifier.fillMaxSize().padding(padding))
        }
    }
}

@Composable
private fun BrandMark() {
    Canvas(Modifier.size(27.dp)) {
        val w = size.width
        val h = size.height
        val path = Path().apply {
            moveTo(w * .08f, h * .78f)
            lineTo(w * .34f, h * .52f)
            lineTo(w * .52f, h * .66f)
            lineTo(w * .91f, h * .19f)
        }
        drawPath(path, Mint, style = Stroke(width = 3.dp.toPx()))
        drawLine(Mint, Offset(w * .66f, h * .19f), Offset(w * .91f, h * .19f), 3.dp.toPx())
        drawLine(Mint, Offset(w * .91f, h * .19f), Offset(w * .91f, h * .44f), 3.dp.toPx())
    }
}

@Composable
private fun NavMark(screen: Screen, selected: Boolean) {
    val color = if (selected) Mint else Muted
    Canvas(Modifier.size(23.dp)) {
        val w = size.width
        val s = 2.dp.toPx()
        fun line(x1: Float, y1: Float, x2: Float, y2: Float) {
            drawLine(color, Offset(w*x1, w*y1), Offset(w*x2, w*y2), s)
        }
        when (screen) {
            Screen.DASHBOARD -> {
                for (x in listOf(.12f, .56f)) for (y in listOf(.12f, .56f)) {
                    line(x,y,x+.3f,y); line(x,y+.3f,x+.3f,y+.3f)
                    line(x,y,x,y+.3f); line(x+.3f,y,x+.3f,y+.3f)
                }
            }
            Screen.MARKET -> { line(.1f,.78f,.36f,.48f); line(.36f,.48f,.57f,.64f); line(.57f,.64f,.9f,.2f) }
            Screen.WATCHLIST -> {
                line(.25f,.12f,.75f,.12f); line(.25f,.12f,.25f,.88f)
                line(.75f,.12f,.75f,.88f); line(.25f,.88f,.5f,.68f); line(.5f,.68f,.75f,.88f)
            }
            Screen.TOOLS -> {
                line(.2f,.12f,.8f,.12f); line(.2f,.88f,.8f,.88f)
                line(.2f,.12f,.2f,.88f); line(.8f,.12f,.8f,.88f)
                line(.32f,.37f,.68f,.37f); line(.32f,.57f,.68f,.57f); line(.32f,.72f,.68f,.72f)
            }
        }
    }
}

@Composable
private fun SectionTitle(title: String, subtitle: String) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(title, color = Ink, fontSize = 21.sp, fontWeight = FontWeight.Bold)
        Text(subtitle, color = Muted, fontSize = 13.sp)
    }
}

@Composable
private fun Notice(message: String) {
    Surface(color = Panel, shape = RoundedCornerShape(14.dp)) {
        Text(message, Modifier.fillMaxWidth().padding(16.dp), color = Muted, fontSize = 14.sp)
    }
}

@Composable
private fun QuoteCard(quote: MarketQuote, saved: Boolean, onToggle: () -> Unit) {
    val format = remember(quote.currency) {
        NumberFormat.getCurrencyInstance(if (quote.currency == "INR") Locale("en", "IN") else Locale.US)
    }
    Surface(color = Panel, shape = RoundedCornerShape(16.dp)) {
        Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(42.dp).background(PanelLight, CircleShape), contentAlignment = Alignment.Center) {
                Text(quote.symbol.take(1), color = Mint, fontWeight = FontWeight.Bold, fontSize = 19.sp)
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(quote.name, color = Ink, fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
                Text(quote.symbol, color = Muted, fontSize = 12.sp)
            }
            Column(horizontalAlignment = Alignment.End) {
                Text(format.format(quote.price), color = Ink, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                quote.changePercent?.let {
                    Text(String.format(Locale.US, "%+.2f%%", it), color = if (it >= 0) Mint else Color(0xFFFF7186), fontSize = 12.sp)
                }
            }
            TextButton(onClick = onToggle, contentPadding = PaddingValues(8.dp)) {
                Text(if (saved) "★" else "☆", color = if (saved) Mint else Muted, fontSize = 22.sp)
            }
        }
    }
}

@Composable
private fun TradingViewMarket() {
    AndroidView(
        modifier = Modifier.fillMaxWidth().height(430.dp),
        factory = { context ->
            WebView(context).apply {
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                settings.allowFileAccess = false
                settings.allowContentAccess = false
                webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                        if (!request.isForMainFrame) return false
                        if (request.url.scheme == "https") {
                            runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, request.url)) }
                        }
                        return true
                    }
                }
                loadDataWithBaseURL("https://tradeindia-seven.vercel.app/", """
                    <!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
                    <style>body{margin:0;background:#111e30;color:#9aaec5;font:12px sans-serif}a{color:#38d9a2}</style></head>
                    <body><div class="tradingview-widget-container"><div class="tradingview-widget-container__widget"></div>
                    <small><a href="https://www.tradingview.com/markets/">Market data by TradingView</a></small>
                    <script type="text/javascript" src="https://s3.tradingview.com/external-embedding/embed-widget-market-quotes.js" async>
                    {"title":"Indian markets","width":"100%","height":390,"locale":"en","colorTheme":"dark","isTransparent":true,
                    "symbolsGroups":[{"name":"Indices","symbols":[{"name":"NSE:NIFTY","displayName":"NIFTY 50"},{"name":"BSE:SENSEX","displayName":"SENSEX"},{"name":"NSE:BANKNIFTY","displayName":"BANK NIFTY"}]},
                    {"name":"NSE stocks","symbols":[{"name":"NSE:RELIANCE"},{"name":"NSE:HDFCBANK"},{"name":"NSE:TCS"},{"name":"NSE:INFY"},{"name":"NSE:ICICIBANK"},{"name":"NSE:ITC"}]}]}
                    </script></div></body></html>
                """.trimIndent(), "text/html", "UTF-8", null)
            }
        },
        onRelease = { it.destroy() }
    )
}

@Composable
private fun RiskTools(modifier: Modifier) {
    var capital by remember { mutableStateOf("") }
    var percent by remember { mutableStateOf("1") }
    var entry by remember { mutableStateOf("") }
    var stop by remember { mutableStateOf("") }
    val c = capital.toDoubleOrNull()
    val p = percent.toDoubleOrNull()
    val e = entry.toDoubleOrNull()
    val s = stop.toDoubleOrNull()
    val valid = listOfNotNull(c, p, e, s).all { it.isFinite() } &&
        c != null && p != null && e != null && s != null &&
        c > 0 && p > 0 && p <= 100 && e > s && s > 0
    LazyColumn(modifier, contentPadding = PaddingValues(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item { SectionTitle("Risk calculator", "Illustrative position sizing in INR") }
        item {
            listOf(
                Triple("Capital", capital, { v: String -> capital = v }),
                Triple("Risk percentage", percent, { v: String -> percent = v }),
                Triple("Entry price", entry, { v: String -> entry = v }),
                Triple("Stop price", stop, { v: String -> stop = v })
            ).forEach { (label, value, change) ->
                OutlinedTextField(value, change, Modifier.fillMaxWidth().padding(vertical = 5.dp),
                    label = { Text(label) }, singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal))
            }
        }
        item {
            if (valid) {
                val risk = c!! * p!! / 100
                val quantity = kotlin.math.floor(risk / (e!! - s!!))
                Notice("Planned risk: ₹" + String.format(Locale.US, "%.2f", risk) +
                    "\nIllustrative quantity: " + String.format(Locale.US, "%.0f", quantity))
            } else Notice("Enter positive values with a stop price below the entry price.")
        }
        item { Text("Excludes fees, slippage and gap risk. Educational use only.", color = Muted, fontSize = 12.sp) }
    }
}
