(() => {
  const products = [
    { id: "BTC-USD", name: "Bitcoin" },
    { id: "ETH-USD", name: "Ethereum" },
    { id: "SOL-USD", name: "Solana" }
  ];
  const status = document.getElementById("cryptoStatus");
  const container = document.getElementById("cryptoQuotes");
  if (!status || !container) return;

  const currency = new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: 2
  });
  const cards = new Map();
  let socket;
  let retry;
  let attempts = 0;
  let stopped = false;

  for (const product of products) {
    const card = document.createElement("div");
    card.className = "crypto-quote";
    const title = document.createElement("strong");
    title.textContent = `${product.name} · ${product.id}`;
    const price = document.createElement("div");
    price.className = "crypto-price";
    price.textContent = "—";
    const time = document.createElement("small");
    time.textContent = "Waiting for a trade";
    card.append(title, price, time);
    container.append(card);
    cards.set(product.id, { price, time, lastTime: 0 });
  }

  function reconnect() {
    if (stopped) return;
    status.textContent = "Coinbase feed disconnected · Reconnecting…";
    const delay = Math.min(30000, 1000 * 2 ** Math.min(attempts++, 5));
    retry = setTimeout(connect, delay + Math.random() * 500);
  }

  function connect() {
    if (stopped) return;
    try {
      socket = new WebSocket("wss://ws-feed.exchange.coinbase.com");
      socket.onopen = () => socket.send(JSON.stringify({
        type: "subscribe", product_ids: products.map(product => product.id),
        channels: ["ticker"]
      }));
      socket.onmessage = event => {
        let data;
        try { data = JSON.parse(event.data); } catch { return; }
        if (data.type === "subscriptions") {
          attempts = 0;
          status.textContent = "Coinbase Exchange · Live ticker connected";
        }
        if (data.type === "error") {
          socket.close();
          return;
        }
        if (data.type !== "ticker") return;
        const card = cards.get(data.product_id);
        const price = Number(data.price);
        const time = Date.parse(data.time);
        if (!card || !Number.isFinite(price) || price <= 0 ||
            !Number.isFinite(time) || time < card.lastTime) return;
        card.lastTime = time;
        card.price.textContent = currency.format(price);
        card.time.textContent = `Last trade ${new Date(time).toLocaleTimeString()}`;
      };
      socket.onerror = () => socket.close();
      socket.onclose = reconnect;
    } catch { reconnect(); }
  }

  window.addEventListener("pagehide", () => {
    stopped = true;
    clearTimeout(retry);
    if (socket) {
      socket.onclose = null;
      socket.close();
    }
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) {
      stopped = false;
      status.textContent = "Reconnecting to Coinbase Exchange…";
      connect();
    }
  });
  connect();
})();
