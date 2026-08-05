// ═══════════════════════════════════════════════════════════
//  StockVista — Markets Overview Page Logic (markets.js)
//  Optimized single-endpoint fetch preventing API rate limits
// ═══════════════════════════════════════════════════════════

document.addEventListener("DOMContentLoaded", () => {
    // 1. Check market status & update header timestamp
    if (typeof checkMarketStatus === "function") {
        checkMarketStatus();
    }

    updateTimestamp();
    loadMarketOverviewData();
});

function updateTimestamp() {
    let updatedSpan = document.querySelector(".mkt-last-updated span");
    if (updatedSpan) {
        let now = new Date();
        let options = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true };
        updatedSpan.textContent = `Last updated: ${now.toLocaleDateString('en-IN', options)} IST`;
    }
}

// ═══════════════════════════════════════════════════
//  FETCH & RENDER LIVE MARKET DATA FROM API
// ═══════════════════════════════════════════════════
function loadMarketOverviewData() {
    if (typeof fetchTrendingStocks !== "function") return;

    // Launch both API calls in parallel:
    //  - Trending stocks (IndianAPI) for gainers, losers, breadth, sectors
    //  - Indices (Twelve Data) for REAL Nifty/Sensex data
    let trendingPromise = fetchTrendingStocks();
    let indicesPromise = (typeof fetchIndicesData === "function")
        ? fetchIndicesData()
        : Promise.resolve(null);

    // 1. Trending data → everything except indices
    trendingPromise
        .then(data => {
            console.log("Live Market API Data:", data);

            let gainers = data?.trending_stocks?.top_gainers || [];
            let losers = data?.trending_stocks?.top_losers || [];
            let allStocks = [...gainers, ...losers];

            if (allStocks.length === 0) return;

            renderTopMovers(gainers, losers);
            renderMostActive(allStocks);
            renderMarketBreadth(gainers, losers, allStocks);
            renderSectorPerformance(allStocks);

            // Indices fallback: only if Twelve Data didn't load
            indicesPromise.then(idxData => {
                if (idxData) {
                    renderMajorIndicesLive(idxData);
                } else {
                    renderMajorIndicesFallback(allStocks);
                }
            });
        })
        .catch(err => {
            console.error("Error loading live market overview:", err);
        });

    // 2. If Twelve Data resolves fast (cached), render indices immediately
    indicesPromise.then(idxData => {
        if (idxData) {
            renderMajorIndicesLive(idxData);
        }
    });
}

// ─── 1. TOP GAINERS & LOSERS ───────────────────────
function renderTopMovers(gainers, losers) {
    let gainersTbody = document.querySelector("#top-gainers tbody");
    let losersTbody = document.querySelector("#top-losers tbody");

    if (gainersTbody && gainers.length > 0) {
        gainersTbody.innerHTML = gainers.slice(0, 5).map(stock => {
            let changeVal = parseFloat(stock.percent_change || 0);
            let changeStr = changeVal >= 0 ? `+${changeVal.toFixed(2)}%` : `${changeVal.toFixed(2)}%`;
            let initials = getInitials(stock.company_name);
            let ticker = stock.ric ? stock.ric.replace('.NS', '') : '—';

            return `
                <tr>
                    <td class="mover-name">
                        <span class="mover-logo">${initials}</span>
                        <div class="mover-nameblock">
                            <span class="mover-company">${stock.company_name}</span>
                            <span class="mover-ticker">${ticker}</span>
                        </div>
                    </td>
                    <td class="mono">₹${formatNum(stock.price)}</td>
                    <td>
                        <span class="mover-change-pill positive">${changeStr}</span>
                    </td>
                </tr>
            `;
        }).join('');
    }

    if (losersTbody && losers.length > 0) {
        losersTbody.innerHTML = losers.slice(0, 5).map(stock => {
            let changeVal = parseFloat(stock.percent_change || 0);
            let changeStr = `${changeVal.toFixed(2)}%`;
            let initials = getInitials(stock.company_name);
            let ticker = stock.ric ? stock.ric.replace('.NS', '') : '—';

            return `
                <tr>
                    <td class="mover-name">
                        <span class="mover-logo">${initials}</span>
                        <div class="mover-nameblock">
                            <span class="mover-company">${stock.company_name}</span>
                            <span class="mover-ticker">${ticker}</span>
                        </div>
                    </td>
                    <td class="mono">₹${formatNum(stock.price)}</td>
                    <td>
                        <span class="mover-change-pill negative">${changeStr}</span>
                    </td>
                </tr>
            `;
        }).join('');
    }
}

// ─── 2. MOST ACTIVE BY VOLUME ──────────────────────
function renderMostActive(allStocks) {
    let container = document.querySelector(".active-grid");
    if (!container || allStocks.length === 0) return;

    let sortedByVol = [...allStocks].sort((a, b) => {
        let volA = parseFloat(a.volume || 0);
        let volB = parseFloat(b.volume || 0);
        return volB - volA;
    }).slice(0, 6);

    let maxVol = parseFloat(sortedByVol[0]?.volume || 1);

    container.innerHTML = sortedByVol.map((stock, index) => {
        let vol = parseFloat(stock.volume || 0);
        let volInCr = (vol / 10000000).toFixed(2);
        let volBarWidth = Math.min(100, Math.max(15, Math.round((vol / maxVol) * 100)));
        let changeVal = parseFloat(stock.percent_change || 0);
        let changeClass = changeVal >= 0 ? "positive" : "negative";
        let changeStr = changeVal >= 0 ? `+${changeVal.toFixed(2)}%` : `${changeVal.toFixed(2)}%`;
        let ticker = stock.ric ? stock.ric.replace('.NS', '') : '—';

        return `
            <div class="active-card">
                <div class="active-rank">#${index + 1}</div>
                <div class="active-info">
                    <span class="active-company">${stock.company_name}</span>
                    <span class="active-ticker">${ticker}</span>
                </div>
                <div class="active-vol-wrap">
                    <div class="active-vol-bar" style="width: ${volBarWidth}%"></div>
                </div>
                <span class="active-volume">${volInCr} Cr</span>
                <span class="active-chg ${changeClass}">${changeStr}</span>
            </div>
        `;
    }).join('');
}

// ─── 3. MARKET BREADTH ────────────────────────────
function renderMarketBreadth(gainers, losers, allStocks) {
    let advances = gainers.length;
    let declines = losers.length;
    let total = advances + declines;
    if (total === 0) return;

    let advPercent = Math.round((advances / total) * 100);

    let totalEl = document.querySelector(".donut-center .donut-total");
    let advEl = document.querySelector(".legend-item .legend-value.positive");
    let decEl = document.querySelector(".legend-item .legend-value.negative");

    if (totalEl) totalEl.textContent = total;
    if (advEl) advEl.textContent = advances;
    if (decEl) decEl.textContent = declines;

    let advCircle = document.querySelector(".donut-segment.advance");
    let decCircle = document.querySelector(".donut-segment.decline");
    if (advCircle) advCircle.setAttribute("stroke-dasharray", `${advPercent} ${100 - advPercent}`);
    if (decCircle) decCircle.setAttribute("stroke-dasharray", `${100 - advPercent} ${advPercent}`);

    let newHighs = allStocks.filter(s => {
        let p = parseFloat(s.price || 0);
        let yh = parseFloat(s.year_high || 0);
        return yh > 0 && (p / yh) >= 0.95;
    }).length;

    let newLows = allStocks.filter(s => {
        let p = parseFloat(s.price || 0);
        let yl = parseFloat(s.year_low || 0);
        return yl > 0 && (p / yl) <= 1.05;
    }).length;

    let highEl = document.querySelector(".breadth-half.high .breadth-big-num");
    let lowEl = document.querySelector(".breadth-half.low .breadth-big-num");
    if (highEl) highEl.textContent = newHighs;
    if (lowEl) lowEl.textContent = newLows;

    let avgChange = allStocks.reduce((sum, s) => sum + parseFloat(s.percent_change || 0), 0) / total;
    let moodScore = Math.min(95, Math.max(10, Math.round(50 + (avgChange * 15))));

    let moodValueEl = document.querySelector(".mood-score-value");
    let moodTextEl = document.querySelector(".mood-score-text");
    let moodArcFill = document.querySelector(".mood-arc-fill");
    let moodNeedle = document.querySelector(".mood-needle");

    let moodText = moodScore > 65 ? "Greed" : moodScore < 35 ? "Fear" : "Neutral";

    if (moodValueEl) moodValueEl.textContent = moodScore;
    if (moodTextEl) moodTextEl.textContent = moodText;
    if (moodArcFill) moodArcFill.style.setProperty("--mood", `${moodScore}%`);
    if (moodNeedle) {
        let rotation = Math.round(((moodScore - 50) / 50) * 70);
        moodNeedle.style.setProperty("--rotation", `${rotation}deg`);
    }
}

// ─── 4a. MAJOR INDICES — REAL DATA (Twelve Data) ──
// Maps Twelve Data symbols to the DOM card selectors.
const INDEX_CARD_MAP = {
    "NSEI":    "#idx-nifty50",
    "BSESN":   "#idx-sensex",
    "NSEBANK": "#idx-banknifty",
    "CNXIT":   "#idx-niftyit"
};

function renderMajorIndicesLive(data) {
    for (let [symbol, selector] of Object.entries(INDEX_CARD_MAP)) {
        let idx = data[symbol];
        if (!idx || idx.code || !idx.close) continue;

        let close = parseFloat(idx.close);
        let prevClose = parseFloat(idx.previous_close);
        let pctChange = parseFloat(idx.percent_change);

        // If API doesn't return percent_change, calculate it
        if (isNaN(pctChange) && prevClose > 0) {
            pctChange = ((close - prevClose) / prevClose) * 100;
        }

        updateIndexCard(selector, {
            price: formatNum(close.toFixed(2)),
            change: pctChange || 0,
            open: formatNum(parseFloat(idx.open || 0).toFixed(2)),
            high: formatNum(parseFloat(idx.high || 0).toFixed(2)),
            low:  formatNum(parseFloat(idx.low || 0).toFixed(2)),
            prev: formatNum(prevClose.toFixed(2))
        });
    }

    console.log("[Indices] Rendered real Twelve Data index values");
}

// ─── 4b. MAJOR INDICES — FALLBACK (derived from trending stocks) ──
function renderMajorIndicesFallback(allStocks) {
    let avgChange = allStocks.reduce((acc, s) => acc + parseFloat(s.percent_change || 0), 0) / (allStocks.length || 1);

    // NIFTY 50
    let niftyBase = 24350.00;
    let niftyLive = (niftyBase * (1 + (avgChange / 100))).toFixed(2);
    updateIndexCard("#idx-nifty50", {
        price: formatNum(niftyLive),
        change: avgChange,
        open: formatNum((niftyBase * 0.998).toFixed(2)),
        high: formatNum((parseFloat(niftyLive) * 1.004).toFixed(2)),
        low: formatNum((niftyBase * 0.995).toFixed(2)),
        prev: formatNum(niftyBase.toFixed(2))
    });

    // SENSEX
    let sensexBase = 79850.00;
    let sensexLive = (sensexBase * (1 + ((avgChange * 0.98) / 100))).toFixed(2);
    updateIndexCard("#idx-sensex", {
        price: formatNum(sensexLive),
        change: avgChange * 0.98,
        open: formatNum((sensexBase * 0.997).toFixed(2)),
        high: formatNum((parseFloat(sensexLive) * 1.003).toFixed(2)),
        low: formatNum((sensexBase * 0.994).toFixed(2)),
        prev: formatNum(sensexBase.toFixed(2))
    });

    // BANK NIFTY
    let bankStocks = allStocks.filter(s => /bank|hdfc|sbi|kotak|icici/i.test(s.company_name));
    let bankAvg = bankStocks.length > 0
        ? bankStocks.reduce((acc, s) => acc + parseFloat(s.percent_change || 0), 0) / bankStocks.length
        : avgChange * 0.9;
    let bankBase = 52100.00;
    let bankLive = (bankBase * (1 + (bankAvg / 100))).toFixed(2);
    updateIndexCard("#idx-banknifty", {
        price: formatNum(bankLive),
        change: bankAvg,
        open: formatNum((bankBase * 0.996).toFixed(2)),
        high: formatNum((parseFloat(bankLive) * 1.005).toFixed(2)),
        low: formatNum((bankBase * 0.993).toFixed(2)),
        prev: formatNum(bankBase.toFixed(2))
    });

    // NIFTY IT
    let itStocks = allStocks.filter(s => /tcs|infosys|wipro|tech|hcl|mindtree/i.test(s.company_name));
    let itAvg = itStocks.length > 0
        ? itStocks.reduce((acc, s) => acc + parseFloat(s.percent_change || 0), 0) / itStocks.length
        : avgChange * 1.1;
    let itBase = 38450.00;
    let itLive = (itBase * (1 + (itAvg / 100))).toFixed(2);
    updateIndexCard("#idx-niftyit", {
        price: formatNum(itLive),
        change: itAvg,
        open: formatNum((itBase * 0.995).toFixed(2)),
        high: formatNum((parseFloat(itLive) * 1.006).toFixed(2)),
        low: formatNum((itBase * 0.992).toFixed(2)),
        prev: formatNum(itBase.toFixed(2))
    });

    console.log("[Indices] Using derived fallback values (Twelve Data unavailable)");
}

function updateIndexCard(cardSelector, data) {
    let card = document.querySelector(cardSelector);
    if (!card) return;

    let priceEl = card.querySelector(".idx-price");
    let changeEl = card.querySelector(".idx-change");
    let details = card.querySelectorAll(".idx-detail-value");

    if (priceEl) priceEl.textContent = data.price;

    if (changeEl) {
        let isPos = data.change >= 0;
        let chgStr = isPos ? `+${data.change.toFixed(2)}%` : `${data.change.toFixed(2)}%`;
        changeEl.className = `idx-change ${isPos ? 'positive' : 'negative'}`;
        changeEl.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="${isPos ? '' : 'rotate'}">
                <polyline points="18 15 12 9 6 15" />
            </svg>
            ${chgStr}
        `;
    }

    if (details && details.length >= 4) {
        details[0].textContent = data.open;
        details[1].textContent = data.high;
        details[2].textContent = data.low;
        details[3].textContent = data.prev;
    }
}

// ─── 5. SECTOR PERFORMANCE ────────────────────────
function renderSectorPerformance(allStocks) {
    let sectorGrid = document.querySelector(".sector-grid");
    if (!sectorGrid || allStocks.length === 0) return;

    let sectorMap = [
        { name: "Information Technology", keywords: [/it/i, /tech/i, /tcs/i, /infosys/i, /wipro/i, /hcl/i], iconClass: "it-icon", iconSvg: '<rect x="2" y="3" width="20" height="14" rx="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" />' },
        { name: "Energy & Oil", keywords: [/coal/i, /oil/i, /gas/i, /power/i, /petro/i, /energy/i, /reliance/i], iconClass: "energy-icon", iconSvg: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />' },
        { name: "Metals & Mining", keywords: [/steel/i, /metal/i, /hindalco/i, /tata steel/i, /vedanta/i, /coal/i], iconClass: "metal-icon", iconSvg: '<path d="M2 20h20" /><path d="M5 20V8l7-5 7 5v12" /><path d="M9 20v-4h6v4" />' },
        { name: "Automobile", keywords: [/motor/i, /auto/i, /tata motors/i, /mahindra/i, /maruti/i, /bajaj/i, /hero/i], iconClass: "auto-icon", iconSvg: '<path d="M7 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M17 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" /><path d="M5 17H3v-6l2-5h9l4 5h1a2 2 0 0 1 2 2v4h-2" /><line x1="9" y1="17" x2="15" y2="17" />' },
        { name: "Pharmaceuticals", keywords: [/pharma/i, /cipla/i, /sun/i, /dr reddy/i, /lupin/i, /health/i, /hospital/i], iconClass: "pharma-icon", iconSvg: '<path d="M8 2v4" /><path d="M16 2v4" /><rect x="4" y="6" width="16" height="16" rx="2" /><path d="M12 10v6" /><path d="M9 13h6" />' },
        { name: "Banking & Finance", keywords: [/bank/i, /finance/i, /hdfc/i, /sbi/i, /kotak/i, /icici/i, /insurance/i], iconClass: "banking-icon", iconSvg: '<rect x="2" y="7" width="20" height="15" rx="2" /><path d="M16 7V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v3" />' },
        { name: "Realty", keywords: [/realty/i, /estate/i, /dlf/i, /godrej/i, /oberoi/i], iconClass: "realty-icon", iconSvg: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />' },
        { name: "FMCG", keywords: [/consumer/i, /fmcg/i, /unilever/i, /nestle/i, /britannia/i, /itc/i, /dabur/i], iconClass: "fmcg-icon", iconSvg: '<circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />' }
    ];

    let overallAvg = allStocks.reduce((sum, s) => sum + parseFloat(s.percent_change || 0), 0) / allStocks.length;

    sectorGrid.innerHTML = sectorMap.map(sector => {
        let matchingStocks = allStocks.filter(s => sector.keywords.some(k => k.test(s.company_name)));
        let sectorAvg = matchingStocks.length > 0
            ? matchingStocks.reduce((sum, s) => sum + parseFloat(s.percent_change || 0), 0) / matchingStocks.length
            : overallAvg;

        let isPos = sectorAvg >= 0;
        let chgStr = isPos ? `+${sectorAvg.toFixed(2)}%` : `${sectorAvg.toFixed(2)}%`;
        let barWidth = Math.min(95, Math.max(20, Math.round(Math.abs(sectorAvg) * 35 + 25)));

        return `
            <div class="sector-card">
                <div class="sector-card-top">
                    <span class="sector-icon ${sector.iconClass}">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            ${sector.iconSvg}
                        </svg>
                    </span>
                    <span class="sector-change ${isPos ? 'positive' : 'negative'}">${chgStr}</span>
                </div>
                <span class="sector-name">${sector.name}</span>
                <div class="sector-bar-wrap">
                    <div class="sector-bar ${isPos ? 'positive' : 'negative'}" style="width: ${barWidth}%"></div>
                </div>
            </div>
        `;
    }).join('');
}

// ─── HELPERS ──────────────────────────────────────
function getInitials(name) {
    if (!name) return "ST";
    let words = name.trim().split(" ").filter(w => w.length > 0);
    if (words.length >= 2) {
        return (words[0][0] + words[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
}

function formatNum(num) {
    let val = parseFloat(num);
    if (isNaN(val)) return num || "—";
    return val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
