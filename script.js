const stocks = [
  {name: "Reliance Industries", symbol: "RELIANCE", status: "Research required"},
  {name: "HDFC Bank", symbol: "HDFCBANK", status: "Research required"},
  {name: "TCS", symbol: "TCS", status: "Research required"},
  {name: "Infosys", symbol: "INFY", status: "Research required"},
  {name: "ICICI Bank", symbol: "ICICIBANK", status: "Research required"},
  {name: "ITC", symbol: "ITC", status: "Research required"}
];

function navigate(page) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.remove("active-page");
  });

  document.getElementById(page).classList.add("active-page");

  document.querySelectorAll(".nav").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === page);
  });
}

document.querySelectorAll(".nav").forEach(btn => {
  btn.addEventListener("click", () => navigate(btn.dataset.page));
});

function renderStocks(filter = "") {
  const table = document.getElementById("stockTable");

  const filtered = stocks.filter(s =>
    (s.name + s.symbol).toLowerCase().includes(filter.toLowerCase())
  );

  table.innerHTML = filtered.map(s => `
    <tr>
      <td>${s.name}</td>
      <td>${s.symbol}</td>
      <td>${s.status}</td>
      <td><button class="primary" onclick="openAnalysis('${s.symbol}')">View</button></td>
    </tr>
  `).join("");
}

document.getElementById("stockSearch").addEventListener("input", e => {
  renderStocks(e.target.value);
});

function openAnalysis(symbol) {
  navigate("analysis");
  document.getElementById("analysisSearch").value = symbol;
  analyseStock();
}

function analyseStock() {
  const symbol = document.getElementById("analysisSearch").value.trim().toUpperCase();

  if (!symbol) {
    alert("Please enter a stock symbol");
    return;
  }

  const stock = stocks.find(s => s.symbol === symbol);

  document.getElementById("analysisResult").innerHTML = `
    <h2>${stock ? stock.name : symbol}</h2>
    <p>Symbol: ${symbol}</p>
    <hr>
    <h3>Basic Analysis</h3>
    <p>Company information: Data connection required.</p>
    <h3>Fundamental Analysis</h3>
    <p>Revenue, profit, ROE and debt: Not available yet.</p>
    <h3>Technical Analysis</h3>
    <p>RSI, MACD, EMA: Historical price data required.</p>
    <h3>Daily & Weekly Targets</h3>
    <p>Analysis unavailable until verified market data is connected.</p>
    <p class="muted">No investment recommendation is being generated.</p>
  `;
}

function compareStocks() {
  const a = document.getElementById("compareOne").value.trim().toUpperCase();
  const b = document.getElementById("compareTwo").value.trim().toUpperCase();

  if (!a || !b || a === b) {
    alert("Enter two different stock symbols");
    return;
  }

  document.getElementById("comparison").innerHTML = `
    <h3>${a} vs ${b}</h3>
    <p>Comparison requires verified company financial data.</p>
    <p>Fundamentals: Pending</p>
    <p>Valuation: Pending</p>
    <p>Technical performance: Pending</p>
  `;
}

let watchlist = [];

function addWatch() {
  const symbol = document.getElementById("watchInput").value.trim().toUpperCase();

  if (!/^[A-Z0-9&.-]{1,20}$/.test(symbol)) {
    alert("Enter a valid stock symbol");
    return;
  }

  if (watchlist.includes(symbol)) {
    alert("Already in watchlist");
    return;
  }

  watchlist.push(symbol);
  document.getElementById("watchInput").value = "";
  renderWatchlist();
}

function renderWatchlist() {
  document.getElementById("watchItems").innerHTML = watchlist.map((s, i) => `
    <div class="card" style="margin-top:12px">
      <b>${s}</b>
      <button class="primary" onclick="removeWatch(${i})">Remove</button>
    </div>
  `).join("");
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

  if (![capital, percent, entry, stop].every(Number.isFinite) ||
      capital <= 0 || percent <= 0 || percent > 100 ||
      entry <= 0 || stop <= 0 || stop >= entry) {
    alert("Enter valid positive values. Stop loss must be below entry.");
    return;
  }

  const riskAmount = capital * percent / 100;
  const perShareRisk = entry - stop;
  const quantity = Math.floor(riskAmount / perShareRisk);
  const totalValue = quantity * entry;

  document.getElementById("riskResult").innerHTML = `
    <hr>
    <h3>Hypothetical Risk Result</h3>
    <p>Maximum planned loss: ₹${riskAmount.toFixed(2)}</p>
    <p>Risk per share: ₹${perShareRisk.toFixed(2)}</p>
    <p>Illustrative quantity: ${quantity}</p>
    <p>Approximate position value: ₹${totalValue.toFixed(2)}</p>
    <p class="muted">Excludes brokerage, taxes, slippage and gap risk. Not a trade recommendation.</p>
  `;
}

const lessons = [
  ["What is a Stock?", "A stock represents ownership in a company."],
  ["What is NSE?", "NSE is the National Stock Exchange of India."],
  ["What is BSE?", "BSE is the Bombay Stock Exchange."],
  ["What is P/E Ratio?", "It compares share price with earnings per share."],
  ["What is RSI?", "RSI measures recent price momentum."],
  ["What is Stop Loss?", "A planned exit level to help limit potential losses."]
];

document.getElementById("lessons").innerHTML = lessons.map((lesson, i) => `
  <div class="card">
    <h3>${i + 1}. ${lesson[0]}</h3>
    <p>${lesson[1]}</p>
  </div>
`).join("");

document.getElementById("mode").addEventListener("change", e => {
  document.body.dataset.mode = e.target.value;
  alert(e.target.value === "beginner"
    ? "Beginner mode selected"
    : "Advanced mode selected. Detailed analytics will be added in the next phase.");
});

document.getElementById("marketDate").textContent =
  new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

renderStocks();

const canvas = document.getElementById("marketChart");

new Chart(canvas, {
  type: "line",
  data: {
    labels: ["9:15", "9:30", "10:00", "10:30", "11:00", "11:30", "12:00"],
    datasets: [{
      label: "Illustrative index",
      data: [100, 102, 101, 105, 103, 108, 110],
      borderColor: "#48d6a0",
      backgroundColor: "rgba(72,214,160,0.08)",
      fill: true,
      tension: 0.35
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {display: false}
    },
    scales: {
      x: {
        ticks: {color: "#8c9bb0"},
        grid: {color: "#26354b"}
      },
      y: {
        ticks: {color: "#8c9bb0"},
        grid: {color: "#26354b"}
      }
    }
  }
});