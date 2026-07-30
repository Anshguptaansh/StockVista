// ═══════════════════════════════════════════════════════════
//  StockVista — Watchlist Page Logic (watchlist.js)
// ═══════════════════════════════════════════════════════════

let savedTotal = document.getElementById("wl-total-count");
let savedgainers = document.getElementById("wl-gainers");
let savedlosers = document.getElementById("wl-losers");
let wlbadge = document.getElementById("wl-badge");
let searchinput = document.getElementById("wl-add-input");
let searchbtn = document.getElementById("wl-add-btn");
let sortSelect = document.getElementById("wl-sort");
let viewGridBtn = document.getElementById("view-grid");
let viewListBtn = document.getElementById("view-list");
let emptyState = document.getElementById("wl-empty");

let watchlistData = [];

// ─── Default Initial Stocks (for first-time visitors) ───
const DEFAULT_WATCHLIST = [
    { name: "Reliance Industries", ticker: "RELIANCE", priceRaw: 2950.50, price: "₹2,950.50", changePercent: 1.25, change: "+1.25%", open: "₹2,920.00", high: "₹2,965.00", low: "₹2,910.00", marketCap: "₹19,95,000 Cr", sector: "Energy & Oil" },
    { name: "Tata Consultancy Services", ticker: "TCS", priceRaw: 3840.20, price: "₹3,840.20", changePercent: 0.85, change: "+0.85%", open: "₹3,810.00", high: "₹3,860.00", low: "₹3,800.00", marketCap: "₹13,88,000 Cr", sector: "IT Services" },
    { name: "HDFC Bank", ticker: "HDFCBANK", priceRaw: 1642.00, price: "₹1,642.00", changePercent: -0.45, change: "-0.45%", open: "₹1,655.00", high: "₹1,660.00", low: "₹1,638.00", marketCap: "₹12,48,000 Cr", sector: "Banking" }
];

// ─── Toast Helper ───
function showToast(message, type = "info") {
    let existing = document.querySelector(".toast-notification");
    if (existing) existing.remove();

    let toast = document.createElement("div");
    toast.className = `toast-notification toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                ${type === "error"
            ? '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>'
            : type === "success"
                ? '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'
                : '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>'
        }
            </svg>
            <span>${message}</span>
        </div>
    `;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("show"));
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// ─── LocalStorage Sync ───
function saveWatchlistToStorage() {
    localStorage.setItem("stockvista_watchlist", JSON.stringify(watchlistData));
}

function loadWatchlistFromStorage() {
    let saved = localStorage.getItem("stockvista_watchlist");
    if (saved) {
        try {
            watchlistData = JSON.parse(saved);
        } catch (e) {
            console.error("Error parsing saved watchlist", e);
            watchlistData = DEFAULT_WATCHLIST.map((item, idx) => ({ ...item, id: Date.now().toString() + idx }));
        }
    } else {
        // Pre-populate defaults for new users
        watchlistData = DEFAULT_WATCHLIST.map((item, idx) => ({ ...item, id: Date.now().toString() + idx }));
        saveWatchlistToStorage();
    }
    renderWatchlist();
    refreshLivePrices();
}

// ─── Refresh Live Prices for Saved Watchlist ───
function refreshLivePrices() {
    if (typeof fetchStockData !== "function" || watchlistData.length === 0) return;

    // Fetch sequentially with 200ms delay to prevent API burst rate limits
    watchlistData.reduce((promiseChain, item, index) => {
        return promiseChain.then(() => {
            return new Promise((resolve) => {
                fetchStockData(item.name)
                    .then(data => {
                        let sd = data.stockDetailsReusableData || {};
                        let changePercent = parseFloat(sd.percentChange || item.changePercent || 0);
                        let changeStr = changePercent >= 0 ? `+${changePercent.toFixed(2)}%` : `${changePercent.toFixed(2)}%`;
                        let priceVal = parseFloat(data.currentPrice?.BSE || data.currentPrice?.NSE || item.priceRaw);

                        watchlistData[index] = {
                            ...item,
                            priceRaw: priceVal,
                            price: `₹${data.currentPrice?.BSE || data.currentPrice?.NSE || item.price}`,
                            changePercent: changePercent,
                            change: changeStr,
                            open: `₹${sd.open || item.open}`,
                            high: `₹${sd.high || item.high}`,
                            low: `₹${sd.low || item.low}`,
                            marketCap: `₹${sd.marketCap || item.marketCap}`,
                            sector: data.sector || item.sector
                        };

                        saveWatchlistToStorage();
                        renderWatchlist();
                    })
                    .catch(() => { })
                    .finally(() => setTimeout(resolve, 200));
            });
        });
    }, Promise.resolve());
}

// ─── Update Header Statistics ───
function updateStats() {
    let total = watchlistData.length;
    let gainers = watchlistData.filter(item => item.changePercent >= 0).length;
    let losers = watchlistData.filter(item => item.changePercent < 0).length;

    if (savedTotal) savedTotal.textContent = total;
    if (savedgainers) savedgainers.textContent = gainers;
    if (savedlosers) savedlosers.textContent = losers;
    if (wlbadge) wlbadge.textContent = total;
}

// ─── Add Stock Function ───
function handleAddStock(customQuery = null) {
    let searchinputvalue = (customQuery || searchinput.value).trim();
    if (!searchinputvalue) {
        showToast("Please enter a company name.", "error");
        return;
    }

    // Check if already in watchlist
    let exists = watchlistData.some(
        item => item.name.toLowerCase() === searchinputvalue.toLowerCase() ||
            item.ticker.toLowerCase() === searchinputvalue.toLowerCase()
    );

    if (exists) {
        showToast(`"${searchinputvalue}" is already in your watchlist.`, "info");
        searchinput.value = "";
        return;
    }

    if (searchbtn) searchbtn.disabled = true;

    fetchStockData(searchinputvalue)
        .then(data => {
            let sd = data.stockDetailsReusableData || {};
            let changePercent = parseFloat(sd.percentChange || 0);
            let changeStr = changePercent >= 0 ? `+${changePercent.toFixed(2)}%` : `${changePercent.toFixed(2)}%`;

            let companyData = {
                id: Date.now().toString(),
                name: data.companyName,
                ticker: data.nseSymbol || data.bseCode || "—",
                priceRaw: parseFloat(data.currentPrice.BSE || data.currentPrice.NSE || 0),
                price: `₹${data.currentPrice.BSE || data.currentPrice.NSE || 'N/A'}`,
                changePercent: changePercent,
                change: changeStr,
                open: `₹${sd.open || 'N/A'}`,
                high: `₹${sd.high || 'N/A'}`,
                low: `₹${sd.low || 'N/A'}`,
                marketCap: `₹${sd.marketCap || 'N/A'}`,
                sector: data.sector || "—",
            };

            watchlistData.unshift(companyData);
            saveWatchlistToStorage();
            renderWatchlist();

            searchinput.value = "";
            searchinput.focus();
            if (searchbtn) searchbtn.disabled = false;

            showToast(`Added ${companyData.name} to Watchlist`, "success");
        })
        .catch(error => {
            console.error("Watchlist fetch error:", error);
            showToast(`Could not find "${searchinputvalue}". Try a different name.`, "error");
            if (searchbtn) searchbtn.disabled = false;
        });
}

// ─── Render Watchlist Cards ───
function renderWatchlist() {
    let container = document.getElementById("wl-grid");
    if (!container) return;

    if (watchlistData.length === 0 && emptyState) {
        emptyState.style.display = "block";
    } else if (emptyState) {
        emptyState.style.display = "none";
    }

    // "Add More" Placeholder Card
    let addCardHTML = `
        <div class="wl-card wl-card-add" id="wl-card-add">
            <div class="wl-card-add-inner">
                <div class="wl-add-plus-circle">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                </div>
                <span class="wl-add-card-text">Add a Stock</span>
                <span class="wl-add-card-sub">Search & save companies to your watchlist</span>
            </div>
        </div>
    `;

    // Apply sorting
    let sortedList = [...watchlistData];
    let sortVal = sortSelect ? sortSelect.value : "name";

    if (sortVal === "name") {
        sortedList.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortVal === "price-high") {
        sortedList.sort((a, b) => b.priceRaw - a.priceRaw);
    } else if (sortVal === "price-low") {
        sortedList.sort((a, b) => a.priceRaw - b.priceRaw);
    } else if (sortVal === "change") {
        sortedList.sort((a, b) => b.changePercent - a.changePercent);
    }

    let cardsHTML = sortedList.map(item => {
        let isPositive = item.changePercent >= 0;
        let sparkClass = isPositive ? 'positive' : 'negative';
        let initial = item.name ? item.name[0].toUpperCase() : '?';

        return `
            <div class="wl-card" data-id="${item.id}">
                <div class="wl-card-top-accent ${sparkClass}"></div>
                <div class="wl-card-header">
                    <div class="wl-card-identity">
                        <div class="wl-card-logo">${initial}</div>
                        <div class="wl-card-nameblock">
                            <span class="wl-card-name">${item.name}</span>
                            <span class="wl-card-ticker">${item.ticker}</span>
                        </div>
                    </div>
                    <button class="wl-card-remove" title="Remove from watchlist">
                        <svg viewBox="0 0 24 24" width="16" height="16">
                            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill="currentColor"></path>
                        </svg>
                    </button>
                </div>
                <div class="wl-card-price-row">
                    <span class="wl-card-price">${item.price}</span>
                    <span class="wl-card-change ${sparkClass}">
                        <svg viewBox="0 0 24 24" width="14" height="14" style="${isPositive ? '' : 'transform: rotate(180deg);'}">
                            <path d="M12 4l-8 8h6v8h4v-8h6z" fill="currentColor"></path>
                        </svg>
                        ${item.change}
                    </span>
                </div>
                <div class="wl-sparkline-wrap">
                    <div class="wl-sparkline ${sparkClass}">
                        <div class="spark-bar" style="height:40%"></div>
                        <div class="spark-bar" style="height:55%"></div>
                        <div class="spark-bar" style="height:45%"></div>
                        <div class="spark-bar" style="height:60%"></div>
                        <div class="spark-bar" style="height:52%"></div>
                        <div class="spark-bar" style="height:70%"></div>
                        <div class="spark-bar" style="height:65%"></div>
                        <div class="spark-bar" style="height:80%"></div>
                        <div class="spark-bar" style="height:75%"></div>
                        <div class="spark-bar" style="height:85%"></div>
                        <div class="spark-bar" style="height:78%"></div>
                        <div class="spark-bar" style="height:90%"></div>
                    </div>
                </div>

                <div class="wl-card-metrics">
                    <div class="wl-metric">
                        <span class="wl-metric-label">Open</span>
                        <span class="wl-metric-value">${item.open}</span>
                    </div>
                    <div class="wl-metric">
                        <span class="wl-metric-label">High</span>
                        <span class="wl-metric-value">${item.high}</span>
                    </div>
                    <div class="wl-metric">
                        <span class="wl-metric-label">Low</span>
                        <span class="wl-metric-value">${item.low}</span>
                    </div>
                    <div class="wl-metric">
                        <span class="wl-metric-label">Mkt Cap</span>
                        <span class="wl-metric-value">${item.marketCap}</span>
                    </div>
                </div>
                <div class="wl-card-footer">
                    <span class="wl-card-sector">${item.sector}</span>
                    <a href="index.html?search=${encodeURIComponent(item.name)}" class="wl-card-detail-link">View Details →</a>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = cardsHTML + addCardHTML;
    updateStats();

    // Re-attach add card listener
    let addCard = document.getElementById("wl-card-add");
    if (addCard) {
        addCard.addEventListener("click", () => {
            searchinput.focus();
        });
    }
}

// ─── Listeners ───
if (searchbtn) searchbtn.addEventListener("click", () => handleAddStock());

if (searchinput) {
    searchinput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleAddStock();
        }
    });
}

// Quick Add Suggestion Chips
document.querySelectorAll(".suggestion-chip").forEach(chip => {
    chip.addEventListener("click", () => {
        let name = chip.textContent.replace(/^\+\s*/, '').trim();
        searchinput.value = name;
        handleAddStock(name);
    });
});

// Remove Stock Delegation
document.getElementById("wl-grid").addEventListener("click", (e) => {
    let removeBtn = e.target.closest(".wl-card-remove");
    if (!removeBtn) return;

    let card = removeBtn.closest(".wl-card");
    let id = card.getAttribute("data-id");

    if (id) {
        let removedItem = watchlistData.find(item => item.id === id);
        watchlistData = watchlistData.filter(item => item.id !== id);
        saveWatchlistToStorage();
        renderWatchlist();
        if (removedItem) {
            showToast(`Removed ${removedItem.name} from Watchlist`, "info");
        }
    }
});

// Sort Select Listener
if (sortSelect) {
    sortSelect.addEventListener("change", () => {
        renderWatchlist();
    });
}

// View Toggle Listeners (Grid vs List)
if (viewGridBtn && viewListBtn) {
    viewGridBtn.addEventListener("click", () => {
        viewGridBtn.classList.add("active");
        viewListBtn.classList.remove("active");
        document.getElementById("wl-grid").classList.remove("list-view");
    });

    viewListBtn.addEventListener("click", () => {
        viewListBtn.classList.add("active");
        viewGridBtn.classList.remove("active");
        document.getElementById("wl-grid").classList.add("list-view");
    });
}

// Initialize on page load
loadWatchlistFromStorage();
