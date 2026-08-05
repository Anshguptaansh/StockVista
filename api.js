// ═══════════════════════════════════════════════════════════
//  StockVista — Shared API Client (api.js)
//  Routes requests through Vercel Serverless Functions
//  /api/stock, /api/trending, /api/indices (Twelve Data)
// ═══════════════════════════════════════════════════════════

// ─── API Keys for LOCAL development only ──────────────────
// In production (Vercel), requests go through /api/* serverless
// functions which read keys from process.env — no keys exposed.
const INDIAN_API_KEY_LOCAL = "sk-live-eohYuDqVLG3mN0OBRvpP5cvslNE6qCAdJxVJcHTW";
const TWELVEDATA_API_KEY   = "7401962e83054de9b32d612ad5aa4461";

// ─── Twelve Data Config ───────────────────────────────────
const INDICES_SYMBOLS   = "NSEI,BSESN,NSEBANK,CNXIT";
const INDICES_CACHE_KEY = "stockvista_indices_cache";
const INDICES_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// ─── Fetch stock data by company name ─────────────────────
function fetchStockData(companyName) {
    let isLocal = window.location.protocol === "file:" || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    let endpoint = isLocal 
        ? `https://stock.indianapi.in/stock?name=${encodeURIComponent(companyName)}`
        : `/api/stock?name=${encodeURIComponent(companyName)}`;

    let headers = isLocal ? { "X-Api-Key": INDIAN_API_KEY_LOCAL } : {};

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
    let isLocal = window.location.protocol === "file:" || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    let endpoint = isLocal 
        ? "https://stock.indianapi.in/trending"
        : "/api/trending";

    let headers = isLocal ? { "X-Api-Key": INDIAN_API_KEY_LOCAL } : {};

    return fetch(endpoint, { headers })
        .then((response) => {
            if (!response.ok) {
                throw new Error(`API returned status ${response.status}`);
            }
            return response.json();
        });
}

// ─── Fetch Major Indices from Twelve Data ─────────────────
// Single batch call for NIFTY 50, SENSEX, BANK NIFTY & NIFTY IT.
// Uses localStorage cache (5 min TTL) so repeated page loads cost 0 API calls.
function fetchIndicesData() {
    // 1. Check localStorage cache first
    try {
        let cached = localStorage.getItem(INDICES_CACHE_KEY);
        if (cached) {
            let parsed = JSON.parse(cached);
            if (Date.now() - parsed.timestamp < INDICES_CACHE_TTL) {
                console.log("[Indices] Serving from cache (age: " + Math.round((Date.now() - parsed.timestamp) / 1000) + "s)");
                return Promise.resolve(parsed.data);
            }
        }
    } catch (e) { /* cache read failed, proceed to fetch */ }

    // 2. Determine endpoint
    let isLocal = window.location.protocol === "file:" || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

    if (isLocal && !TWELVEDATA_API_KEY) {
        console.warn("[Indices] No TWELVEDATA_API_KEY set — falling back to derived indices.");
        return Promise.resolve(null);
    }

    let endpoint = isLocal
        ? `https://api.twelvedata.com/quote?symbol=${INDICES_SYMBOLS}&apikey=${TWELVEDATA_API_KEY}`
        : "/api/indices";

    // 3. Fetch from Twelve Data (1 call = all 4 indices)
    return fetch(endpoint)
        .then(response => {
            if (!response.ok) {
                throw new Error(`Twelve Data returned status ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            // Validate — at least one index should have a "close" value
            let symbols = Object.keys(data);
            let hasData = symbols.some(s => data[s] && data[s].close && !data[s].code);
            if (!hasData) {
                console.warn("[Indices] API returned no usable data:", data);
                return null;
            }

            // Cache the successful response
            try {
                localStorage.setItem(INDICES_CACHE_KEY, JSON.stringify({
                    timestamp: Date.now(),
                    data: data
                }));
            } catch (e) { /* localStorage full or unavailable */ }

            console.log("[Indices] Fresh data fetched from Twelve Data");
            return data;
        })
        .catch(err => {
            console.warn("[Indices] Twelve Data fetch failed, using fallback:", err.message);
            return null;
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
