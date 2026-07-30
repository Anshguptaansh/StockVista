// ═══════════════════════════════════════════════════════════
//  StockVista — Shared API Client (api.js)
//  Routes requests through secure Vercel Serverless Functions (/api/stock & /api/trending)
// ═══════════════════════════════════════════════════════════

// ─── Fetch stock data by company name ─────────────────────
function fetchStockData(companyName) {
    let isFileProtocol = window.location.protocol === "file:";
    let endpoint = isFileProtocol 
        ? `https://stock.indianapi.in/stock?name=${encodeURIComponent(companyName)}`
        : `/api/stock?name=${encodeURIComponent(companyName)}`;

    let headers = isFileProtocol ? { "X-Api-Key": "sk-live-m1UzmDYy6fHaaGKSKh7ByUYmvPhi7uqcTw8lODkD" } : {};

    return fetch(endpoint, { headers })
        .then((response) => {
            if (!response.ok) {
                throw new Error(`API returned status ${response.status}`);
            }
            return response.json();
        })
        .then((data) => {
            if (!data || (!data.companyName && !data.trending_stocks)) {
                throw new Error(`No data found for "${companyName}".`);
            }
            return data;
        });
}

// ─── Fetch trending stocks (Top Gainers & Losers) ────────
function fetchTrendingStocks() {
    let isFileProtocol = window.location.protocol === "file:";
    let endpoint = isFileProtocol 
        ? "https://stock.indianapi.in/trending"
        : "/api/trending";

    let headers = isFileProtocol ? { "X-Api-Key": "sk-live-m1UzmDYy6fHaaGKSKh7ByUYmvPhi7uqcTw8lODkD" } : {};

    return fetch(endpoint, { headers })
        .then((response) => {
            if (!response.ok) {
                throw new Error(`API returned status ${response.status}`);
            }
            return response.json();
        });
}

// ─── HELPER: Find a metric from keyMetrics array ──────────
function findMetric(arr, keyword) {
    if (!arr || !Array.isArray(arr)) return "N/A";
    let cleanKeyword = keyword.toLowerCase().replace(/\s/g, "");
    let item = arr.find(
        (entry) =>
            entry.key &&
            entry.key.toLowerCase().replace(/\s/g, "").includes(cleanKeyword)
    );
    return item && item.value !== null ? item.value : "N/A";
}

// ─── MARKET STATUS CHECK ──────────────────────────────────
function checkMarketStatus() {
    let statusEl = document.getElementById("market_status");
    if (!statusEl) return;

    let now = new Date();
    let istTimeStr = now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
    let istDate = new Date(istTimeStr);

    let day = istDate.getDay();
    let hours = istDate.getHours();
    let minutes = istDate.getMinutes();

    let totalMinutes = hours * 60 + minutes;
    let openMinutes = 9 * 60 + 15;   // 9:15 AM IST
    let closeMinutes = 15 * 60 + 30; // 3:30 PM IST

    let isOpen = (day >= 1 && day <= 5) && (totalMinutes >= openMinutes && totalMinutes <= closeMinutes);

    statusEl.classList.remove("open", "closed");

    if (isOpen) {
        statusEl.classList.add("open");
        statusEl.innerHTML = `<span class="pulse-dot"></span> MARKET OPEN`;
    } else if (day === 0 || day === 6) {
        statusEl.classList.add("closed");
        statusEl.innerHTML = `<span class="pulse-dot"></span> MARKET CLOSED (WEEKEND)`;
    } else {
        statusEl.classList.add("closed");
        statusEl.innerHTML = `<span class="pulse-dot"></span> MARKET CLOSED`;
    }
}

checkMarketStatus();
setInterval(checkMarketStatus, 60000);
