const stocks = [
  { name: "Reliance Industries", symbol: "RELIANCE" },
  { name: "HDFC Bank", symbol: "HDFCBANK" },
  { name: "TCS", symbol: "TCS" },
  { name: "Infosys", symbol: "INFY" },
  { name: "ICICI Bank", symbol: "ICICIBANK" },
  { name: "ITC", symbol: "ITC" }
];

let marketStocks = [];
let watchlist = [];
let marketChart = null;

function navigate(page) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.remove("active-page");
  });

  const selected = document.getElementById(page);

  if (selected) selected.classList.add("active-page");

  document.querySelectorAll(".nav").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === page);
  });
}

document.querySelectorAll(".nav").forEach(btn => {
  btn.addEventListener("click", () => navigate(btn.dataset.page));
});

document.getElementById("marketDate").textContent =
  new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

function showStatus(message) {
  ["marketStatusMarket"].forEach(id => {
    const element = document.getElementById(id);
    if (element) element.textContent = message;
  });
}

function money(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return "₹" + number.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function renderStocks(filter = "") {
  const table = document.getElementById("stockTable");

  if (!table) return;

  const filtered = marketStocks.filter(stock =>
    (stock.name + stock.symbol)
      .toLowerCase()
      .includes(filter.toLowerCase())
  );

  if (!filtered.length) {
    table.innerHTML = `
      <tr>
        <td colspan="7">
          No verified live market data available.
        </td>
      </tr>`;
    return;
  }

  table.innerHTML = filtered.map(stock => `
    <tr>
      <td>${stock.name}</td>
      <td>${stock.symbol}</td>
      <td>${money(stock.ltp)}</td>
      <td>${stock.changePercent == null ? "—" : Number(stock.changePercent).toFixed(2) + "%"}</td>
      <td>${stock.volume == null ? "—" : Number(stock.volume).toLocaleString("en-IN")}</td>
      <td>${stock.status}</td>
      <td>
        <button class="primary"
          onclick="openAnalysis('${stock.symbol}')">
          View
        </button>
      </td>
    </tr>
  `).join("");
}

async function loadLiveMarketData() {
  if (loadLiveMarketData.pending) return;
  loadLiveMarketData.pending = true;
  showStatus("Checking Upstox stock API…");

  try {
    const symbols = [...stocks.map(s => s.symbol), "NIFTY", "SENSEX", "BANKNIFTY"].join(",");

    const response = await fetch(
      `/api/market?symbols=${encodeURIComponent(symbols)}`
    );

    const result = await response.json();

    if (!response.ok || result.status !== "LIVE") {
      throw new Error(result.message || result.status);
    }

    if (!Array.isArray(result.data)) {
      throw new Error("Invalid market data response");
    }

    marketStocks = result.data.filter(item => stocks.some(s => s.symbol === item.symbol)).map(item => ({
      name: item.name || item.symbol,
      symbol: item.symbol,
      ltp: Number(item.ltp),
      change: item.change == null ? null : Number(item.change),
      changePercent: item.changePercent == null ? null : Number(item.changePercent),
      volume: item.volume == null ? null : Number(item.volume),
      timestamp: item.timestamp,
      status: "Upstox quote"
    }));

    renderStocks(document.getElementById("stockSearch")?.value || "");
    renderWatchlist();
    const indexMap = {
      NIFTY: ["niftyPrice", "niftyChange"],
      SENSEX: ["sensexPrice", "sensexChange"],
      BANKNIFTY: ["bankNiftyPrice", "bankNiftyChange"]
    };
    let indexCount = 0;
    for (const item of result.data) {
      const ids = indexMap[item.symbol];
      if (!ids) continue;
      indexCount++;
      document.getElementById(ids[0]).textContent = Number(item.ltp).toLocaleString("en-IN", { maximumFractionDigits: 2 });
      document.getElementById(ids[1]).textContent = item.changePercent == null
        ? "Change unavailable" : Number(item.changePercent).toFixed(2) + "%";
    }
    document.getElementById("indexCards").hidden = indexCount === 0;
    const movers = marketStocks.filter(s => s.changePercent !== null && Number.isFinite(s.changePercent));
    const ranked = [...movers].sort((a, b) => b.changePercent - a.changePercent);
    const gain = ranked.find(s => s.changePercent > 0);
    const loss = [...ranked].reverse().find(s => s.changePercent < 0);
    document.getElementById("topGainers").textContent = gain ? gain.symbol + " +" + gain.changePercent.toFixed(2) + "%" : "No gainers in tracked stocks";
    document.getElementById("topLosers").textContent = loss ? loss.symbol + " " + loss.changePercent.toFixed(2) + "%" : "No losers in tracked stocks";
    document.getElementById("marketMood").textContent = movers.length
      ? movers.filter(s => s.changePercent > 0).length + " of " + movers.length + " tracked stocks up"
      : "Change data unavailable";
    document.getElementById("marketBreadth").hidden = !movers.length;
    showStatus("Upstox stock API connected · Quotes received");

  } catch (error) {
    marketStocks = [];
    renderStocks();
    renderWatchlist();
    showStatus(error.message + " · TradingView display remains available above.");
    document.getElementById("indexCards").hidden = true;
    document.getElementById("marketBreadth").hidden = true;

    document.getElementById("niftyPrice").textContent = "—";
    document.getElementById("sensexPrice").textContent = "—";
    document.getElementById("bankNiftyPrice").textContent = "—";
  } finally {
    loadLiveMarketData.pending = false;
  }
}

document.getElementById("stockSearch")?.addEventListener(
  "input",
  event => renderStocks(event.target.value)
);

function openAnalysis(symbol) {
  navigate("analysis");
  document.getElementById("analysisSearch").value = symbol;
  analyseStock();
}

function analyseStock() {
  const symbol = document.getElementById("analysisSearch")
    .value.trim().toUpperCase();

  const stock = marketStocks.find(s => s.symbol === symbol);

  document.getElementById("analysisResult").innerHTML = `
    <h2>${stock ? stock.name : symbol}</h2>
    <p>Symbol: ${symbol}</p>
    <hr>
    <h3>Market Price</h3>
    <p>${stock ? money(stock.ltp) : "Verified data unavailable"}</p>
    <h3>Fundamental Analysis</h3>
    <p>Requires verified financial statements.</p>
    <h3>Technical Analysis</h3>
    <p>Requires verified historical market data.</p>
    <h3>Daily and Weekly Targets</h3>
    <p>Not available until sufficient verified data is connected.</p>
  `;
}

function compareStocks() {
  const a = document.getElementById("compareOne").value.trim().toUpperCase();
  const b = document.getElementById("compareTwo").value.trim().toUpperCase();

  if (!a || !b || a === b) {
    alert("Enter two different stock symbols.");
    return;
  }

  const first = marketStocks.find(s => s.symbol === a);
  const second = marketStocks.find(s => s.symbol === b);

  document.getElementById("comparison").innerHTML = `
    <h3>${a} vs ${b}</h3>
    <p>${a}: ${first ? money(first.ltp) : "Data unavailable"}</p>
    <p>${b}: ${second ? money(second.ltp) : "Data unavailable"}</p>
    <p>Fundamental comparison requires verified financial data.</p>
  `;
}

function addWatch() {
  const symbol = document.getElementById("watchInput")
    .value.trim().toUpperCase();

  if (!/^[A-Z0-9&.-]{1,20}$/.test(symbol)) {
    alert("Enter a valid stock symbol.");
    return;
  }

  if (watchlist.includes(symbol)) {
    alert("Already in watchlist.");
    return;
  }

  watchlist.push(symbol);

  document.getElementById("watchInput").value = "";

  renderWatchlist();
}

function renderWatchlist() {
  document.getElementById("watchItems").innerHTML =
    watchlist.map((symbol, index) => {
      const stock = marketStocks.find(s => s.symbol === symbol);

      return `
        <div class="card">
          <b>${symbol}</b>
          <p>Price: ${stock ? money(stock.ltp) : "Unavailable"}</p>
          <p>Status: ${stock ? "LIVE" : "Not available"}</p>
          <button class="primary" onclick="removeWatch(${index})">
            Remove
          </button>
        </div>`;
    }).join("");
}

function removeWatch(index) {
  watchlist.splice(index, 1);
  renderWatchlist();
}

function calculateRisk() {
  const capital = Number(document.getElementById("capital").value);
  const percent = Number(document.getElementById("riskPercent").value);
  const entry = Number(document.getElementById("entry").value);
  const stop = Number(document.getElementById("stop").value);

  if (
    ![capital, percent, entry, stop].every(Number.isFinite) ||
    capital <= 0 || percent <= 0 || percent > 100 ||
    entry <= 0 || stop <= 0 || stop >= entry
  ) {
    alert("Enter valid values. Stop loss must be below entry.");
    return;
  }

  const riskAmount = capital * percent / 100;
  const perShareRisk = entry - stop;
  const quantity = Math.floor(riskAmount / perShareRisk);

  document.getElementById("riskResult").innerHTML = `
    <h3>Hypothetical Risk Result</h3>
    <p>Maximum planned loss: ₹${riskAmount.toFixed(2)}</p>
    <p>Risk per share: ₹${perShareRisk.toFixed(2)}</p>
    <p>Illustrative quantity: ${quantity}</p>
    <p>Position value: ₹${(quantity * entry).toFixed(2)}</p>
    <p>Excludes charges, slippage and gap risk.</p>
  `;
}

const lessons = [
  ["What is a Stock?", "A stock represents ownership in a company."],
  ["What is NSE?", "NSE is the National Stock Exchange of India."],
  ["What is BSE?", "BSE is the Bombay Stock Exchange."],
  ["What is P/E Ratio?", "It compares share price with earnings per share."],
  ["What is RSI?", "RSI measures recent price momentum."],
  ["What is Stop Loss?", "A planned exit level to help manage potential losses."]
];

document.getElementById("lessons").innerHTML =
  lessons.map((lesson, index) => `
    <div class="card">
      <h3>${index + 1}. ${lesson[0]}</h3>
      <p>${lesson[1]}</p>
    </div>
  `).join("");

document.getElementById("mode").addEventListener("change", event => {
  document.body.dataset.mode = event.target.value;
});

if (window.Chart) {
  const canvas = document.getElementById("marketChart");

  marketChart = new Chart(canvas, {
    type: "line",
    data: {
      labels: [],
      datasets: [{
        label: "Verified price history",
        data: [],
        borderColor: "#38d9a2",
        backgroundColor: "rgba(56,217,162,0.08)",
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      }
    }
  });
}

renderStocks();
renderWatchlist();
loadLiveMarketData();
setInterval(() => {
  if (!document.hidden) void loadLiveMarketData();
}, 30000);
