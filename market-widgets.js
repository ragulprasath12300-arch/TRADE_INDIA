(() => {
  const config = {
    title: "Indian markets",
    width: "100%",
    height: 400,
    locale: "en",
    colorTheme: "dark",
    isTransparent: true,
    showSymbolLogo: true,
    symbolsGroups: [
      { name: "Indices", symbols: [
        { name: "NSE:NIFTY", displayName: "NIFTY 50" },
        { name: "BSE:SENSEX", displayName: "SENSEX" },
        { name: "NSE:BANKNIFTY", displayName: "BANK NIFTY" }
      ] },
      { name: "NSE stocks", symbols: [
        { name: "NSE:RELIANCE", displayName: "Reliance Industries" },
        { name: "NSE:HDFCBANK", displayName: "HDFC Bank" },
        { name: "NSE:TCS", displayName: "TCS" },
        { name: "NSE:INFY", displayName: "Infosys" },
        { name: "NSE:ICICIBANK", displayName: "ICICI Bank" },
        { name: "NSE:ITC", displayName: "ITC" }
      ] }
    ]
  };

  function loadWidget(host) {
    if (host.dataset.loaded) return;
    host.dataset.loaded = "true";
    const wrapper = document.createElement("div");
    wrapper.className = "tradingview-widget-container";
    const widget = document.createElement("div");
    widget.className = "tradingview-widget-container__widget";
    const credit = document.createElement("small");
    const link = document.createElement("a");
    link.href = "https://www.tradingview.com/markets/";
    link.target = "_blank";
    link.rel = "noopener nofollow";
    link.textContent = "Market data by TradingView";
    credit.append(link);
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-market-quotes.js";
    script.async = true;
    script.textContent = JSON.stringify(config);
    script.onerror = () => {
      widget.textContent = "Market display could not load. Please refresh or visit TradingView.";
    };
    wrapper.append(widget, credit, script);
    host.append(wrapper);
  }

  document.querySelectorAll("#dashboard [data-market-widget]").forEach(loadWidget);
  document.querySelectorAll(".nav").forEach(button => {
    button.addEventListener("click", () => {
      if (button.dataset.page === "market") {
        document.querySelectorAll("#market [data-market-widget]").forEach(loadWidget);
      }
    });
  });
})();
