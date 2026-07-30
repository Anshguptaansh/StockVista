// ═══════════════════════════════════════════════════════════
//  StockVista — Shared API Logic (api.js)
//  Common fetch, helper functions & market status used by
//  both the Dashboard (Index.html) and Watchlist pages.
// ═══════════════════════════════════════════════════════════

const API_BASE = "https://stock.indianapi.in/stock";
const API_KEY = "sk-live-m1UzmDYy6fHaaGKSKh7ByUYmvPhi7uqcTw8lODkD";

// ─── Fetch stock data by company name ─────────────────────
// Returns a Promise that resolves with the parsed JSON data
// or rejects with an error message.
function fetchStockData(companyName) {
    return fetch(`${API_BASE}?name=${encodeURIComponent(companyName)}`, {
        headers: {
            "X-Api-Key": API_KEY,
        },
    })
        .then((response) => {
            if (!response.ok) {
                throw new Error(`API returned status ${response.status}`);
            }
            return response.json();
        })
        .then((data) => {
            if (!data || !data.companyName) {
                throw new Error(`No data found for "${companyName}".`);
            }
            return data;
        });
}

// ─── Fetch trending stocks (Top Gainers & Losers) ────────
function fetchTrendingStocks() {
    return fetch("https://stock.indianapi.in/trending", {
        headers: {
            "X-Api-Key": API_KEY,
        },
    })
        .then((response) => {
            if (!response.ok) {
                throw new Error(`API returned status ${response.status}`);
            }
            return response.json();
        });
}

// ─── HELPER: Find a value from an array by matching a keyword in the key name ───
// Works with arrays like persharedata & mgmtEffectiveness
// Each item looks like: { "key": "bookValueTangibleperShare...", "value": "123.45" }
// We strip ALL spaces from both key and keyword before comparing,
// so "book value" will match "bookValueTangibleperShare..."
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
// Updates the market_status element consistently across all pages.
function checkMarketStatus() {
    let statusEl = document.getElementById("market_status");
    if (!statusEl) return;

    // Convert to Indian Standard Time (IST)
    let now = new Date();
    let istTimeStr = now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
    let istDate = new Date(istTimeStr);

    let day = istDate.getDay(); // 0-6 (Sun-Sat)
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

// Run market status check immediately and auto-refresh every 60s
checkMarketStatus();
setInterval(checkMarketStatus, 60000);
