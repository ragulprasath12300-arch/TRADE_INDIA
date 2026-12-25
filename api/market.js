// Read-only Upstox quotes. The token stays on the server.
const instruments = {
  RELIANCE: ["Reliance Industries", "NSE_EQ|INE002A01018"],
  HDFCBANK: ["HDFC Bank", "NSE_EQ|INE040A01034"],
  TCS: ["TCS", "NSE_EQ|INE467B01029"],
  INFY: ["Infosys", "NSE_EQ|INE009A01021"],
  ICICIBANK: ["ICICI Bank", "NSE_EQ|INE090A01021"],
  ITC: ["ITC", "NSE_EQ|INE154A01025"],
  NIFTY: ["NIFTY 50", "NSE_INDEX|Nifty 50"],
  SENSEX: ["SENSEX", "BSE_INDEX|SENSEX"],
  BANKNIFTY: ["BANK NIFTY", "NSE_INDEX|Nifty Bank"]
};

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ status: "ERROR", message: "Method not allowed" });
  }
  const token = process.env.UPSTOX_ANALYTICS_TOKEN;
  if (!token) {
    return res.status(503).json({
      status: "NOT_CONFIGURED",
      message: "Stock API needs an Upstox Analytics Token"
    });
  }
  const input = typeof req.query.symbols === "string" ? req.query.symbols : "";
  const requested = input ? input.split(",").map(s => s.trim().toUpperCase()) : Object.keys(instruments);
  if (requested.length > Object.keys(instruments).length || requested.some(s => !Object.hasOwn(instruments, s))) {
    return res.status(400).json({ status: "ERROR", message: "Unsupported symbol" });
  }
  const symbols = [...new Set(requested)];
  const keys = symbols.map(s => instruments[s][1]);
  const url = new URL("https://api.upstox.com/v3/market-quote/quotes");
  url.searchParams.set("instrument_key", keys.join(","));
  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) {
      const message = response.status === 401 || response.status === 403
        ? "Upstox token rejected or market-data access unavailable"
        : "Upstox market data is temporarily unavailable";
      return res.status(502).json({ status: "ERROR", message });
    }
    const payload = await response.json();
    if (payload.status !== "success" || !payload.data || typeof payload.data !== "object") {
      throw new Error("Invalid provider response");
    }
    const quotes = Object.values(payload.data);
    const data = symbols.flatMap(symbol => {
      const [name, key] = instruments[symbol];
      const quote = quotes.find(q => q.instrument_token === key);
      const ltp = Number(quote?.last_price);
      const previous = Number(quote?.prev_close_price);
      if (!Number.isFinite(ltp) || ltp <= 0) return [];
      const change = Number.isFinite(previous) && previous > 0 ? ltp - previous : null;
      return [{
        name, symbol, ltp, change,
        changePercent: change === null ? null : change / previous * 100,
        volume: Number.isFinite(Number(quote.volume)) ? Number(quote.volume) : null,
        timestamp: quote.last_trade_time || quote.timestamp || null
      }];
    });
    if (!data.length) {
      return res.status(502).json({ status: "ERROR", message: "No quotes returned by Upstox" });
    }
    return res.status(200).json({ status: "LIVE", source: "Upstox", data });
  } catch {
    return res.status(502).json({ status: "ERROR", message: "Upstox market data is temporarily unavailable" });
  }
}
