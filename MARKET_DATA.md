# Market data

The dashboard and Market Watch embed TradingView's free market widget. Its stock quotes may be delayed and are rendered by TradingView. The widget does not expose a quote API to this application.

The separate /api/market endpoint supports read-only Upstox market quotes for the stock table, indices and watchlist. To enable it, generate a free Analytics Token in Upstox Developer Apps and set UPSTOX_ANALYTICS_TOKEN in the Vercel project environment variables. Redeploy after setting the variable. Keep the token on the server and never commit it.

Check Upstox and exchange terms for the intended audience and display rights before exposing API quotes publicly. The token alone does not grant redistribution rights.

Documentation

- https://upstox.com/developer/api-documentation/analytics-token/
- https://upstox.com/developer/api-documentation/get-full-market-quote-v3/
- https://www.tradingview.com/widget-docs/faq/data/
