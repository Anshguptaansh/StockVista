// ═══════════════════════════════════════════════════════════
//  StockPulse — Shared API Logic (api.js)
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
// Updates the market_status element on whichever page calls it.
function checkMarketStatus() {
    let statusEl = document.getElementById("market_status");
    if (!statusEl) return;

    let now = new Date();
    let day = now.getDay(); // 0-6 (Sun-Sat)
    let hours = now.getHours();
    let minutes = now.getMinutes();

    // Market is open Mon-Fri, 9:15 AM to 3:30 PM IST
    if (day === 0 || day === 6) {
        statusEl.textContent = "● Market Closed (Weekend)";
        statusEl.classList.add("closed");
        return;
    }
    if (
        hours < 9 ||
        (hours === 9 && minutes < 15) ||
        hours > 15 ||
        (hours === 15 && minutes > 30)
    ) {
        statusEl.textContent = "● Market Closed";
        statusEl.classList.add("closed");
    } else {
        statusEl.textContent = "● Market Open";
        statusEl.classList.remove("closed");
    }
}

// Run market status check on every page that loads this script
checkMarketStatus();
