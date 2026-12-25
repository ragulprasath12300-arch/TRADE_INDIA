(() => {
  const screens = new Set([
    "top_gainers", "top_losers", "unusual_volume",
    "above_52wk_high", "below_52wk_low", "ath"
  ]);

  function loadScreen(host) {
    const screen = host.dataset.stockScreen;
    if (host.dataset.loaded || !screens.has(screen)) return;
    host.dataset.loaded = "true";
    host.classList.add("scanner-widget");
    const container = document.createElement("div");
    container.className = "tradingview-widget-container";
    const widget = document.createElement("div");
    widget.className = "tradingview-widget-container__widget";
    const credit = document.createElement("small");
    const link = document.createElement("a");
    link.href = "https://www.tradingview.com/screener/";
    link.target = "_blank";
    link.rel = "noopener nofollow";
    link.textContent = "Stock Screener by TradingView";
    credit.append(link);
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-screener.js";
    script.async = true;
    script.textContent = JSON.stringify({
      width: "100%", height: 280, market: "india", defaultColumn: "overview",
      defaultScreen: screen, showToolbar: false, locale: "en",
      colorTheme: "dark", isTransparent: true
    });
    script.onerror = () => {
      widget.textContent = "TradingView could not load. Check your connection and refresh.";
    };
    container.append(widget, credit, script);
    host.append(container);
  }

  function loadScanner() {
    document.querySelectorAll("[data-stock-screen]").forEach(loadScreen);
  }

  document.querySelectorAll(".nav").forEach(button => {
    if (button.dataset.page === "scanner") button.addEventListener("click", loadScanner);
  });
  if (document.getElementById("scanner")?.classList.contains("active-page")) loadScanner();
})();
