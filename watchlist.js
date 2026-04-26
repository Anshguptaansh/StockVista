let savedTotal = document.getElementById("wl-total-count");
let savedgainers = document.getElementById("wl-gainers");
let savedlosers = document.getElementById("wl-losers");
let savedTotalCount = 0;
let savedgainersCount = 0;
let savedlosersCount = 0;
let searchinputvalue;
let wlbadge = document.getElementById("wl-badge");
wlbadge.textContent = savedTotalCount;
let searchbtn = document.getElementById("wl-add-btn");


// On clicking "Add to Watchlist" button — fetch real data via api.js
searchbtn.addEventListener("click", () => {
    searchinputvalue = document.getElementById("wl-add-input").value.trim();
    if (!searchinputvalue) {
        alert("Please enter a company name.");
        return;
    }

    // fetchStockData is defined in api.js (loaded before this script)
    fetchStockData(searchinputvalue)
        .then(data => {
            console.log("Watchlist API Response:", data);

            let sd = data.stockDetailsReusableData;
            let changePercent = sd.percentChange || 0;
            let changeStr = changePercent >= 0 ? `+${changePercent}%` : `${changePercent}%`;

            // Build companyData from real API response
            let companyData = {
                name: data.companyName,
                ticker: data.nseSymbol || data.bseCode || "—",
                price: `₹${data.currentPrice.BSE || data.currentPrice.NSE || 'N/A'}`,
                change: changeStr,
                open: `₹${sd.open || 'N/A'}`,
                high: `₹${sd.high || 'N/A'}`,
                low: `₹${sd.low || 'N/A'}`,
                marketCap: `₹${sd.marketCap || 'N/A'}`,
                sector: data.sector || "—",
            };

            // Update counts
            savedTotalCount++;
            if (changePercent >= 0) {
                savedgainersCount++;
            } else {
                savedlosersCount++;
            }
            savedTotal.textContent = savedTotalCount;
            savedgainers.textContent = savedgainersCount;
            savedlosers.textContent = savedlosersCount;
            wlbadge.textContent = savedTotalCount;

            addToWatchlist(companyData);

            // Clear input
            document.getElementById("wl-add-input").value = "";
            document.getElementById("wl-add-input").focus();
        })
        .catch(error => {
            console.error("Watchlist fetch error:", error);
            alert(`Could not find "${searchinputvalue}". Try a different company name.`);
        });
});
// Watchlist grid card add
function addToWatchlist(companyData) {
    let container = document.getElementById("wl-grid");

    let isPositive = companyData.change.trim().startsWith('+');
    let sparkClass = isPositive ? 'positive' : 'negative';

    let template = `
        <div class="wl-card">
            <div class="wl-card-top-accent ${sparkClass}"></div>
            <div class="wl-card-header">
                <div class="wl-card-identity">
                    <div class="wl-card-logo"></div>
                    <div class="wl-card-nameblock">
                        <span class="wl-card-name">${companyData.name}</span>
                        <span class="wl-card-ticker">${companyData.ticker}</span>
                    </div>
                </div>
                <button class="wl-card-remove">
                    <svg viewBox="0 0 24 24" width="16" height="16">
                        <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill="currentColor"></path>
                    </svg>
                </button>
            </div>
            <div class="wl-card-price-row">
                <span class="wl-card-price">${companyData.price}</span>
                <span class="wl-card-change ${sparkClass}">
                    <svg viewBox="0 0 24 24" width="14" height="14">
                        <path d="M12 4l-8 8h6v8h4v-8h6z" fill="currentColor"></path>
                    </svg>
                    ${companyData.change}
                </span>
            </div>
         <!-- Sparkline placeholder (pure CSS) -->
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
                        <span class="wl-metric-value">${companyData.open}</span>
                    </div>
                    <div class="wl-metric">
                        <span class="wl-metric-label">High</span>
                        <span class="wl-metric-value">${companyData.high}</span>
                    </div>
                    <div class="wl-metric">
                        <span class="wl-metric-label">Low</span>
                        <span class="wl-metric-value">${companyData.low}</span>
                    </div>
                    <div class="wl-metric">
                        <span class="wl-metric-label">Mkt Cap</span>
                        <span class="wl-metric-value">${companyData.marketCap}</span>
                    </div>
                </div>
                <div class="wl-card-footer">
                    <span class="wl-card-sector">${companyData.sector}</span>
                    <a href="Index.html" class="wl-card-detail-link">View Details →</a>
                </div>
            </div>
        </div>
    `;

    let newclass = document.getElementById("wl-grid").firstElementChild;
    let variable = "wl-card-" + savedTotalCount;
    console.log(variable);
    newclass.setAttribute('id', variable);
    console.log(newclass);
    container.insertAdjacentHTML('afterbegin', template);
}

// Watchlist grid card remove — event delegation (single listener handles all cards)
document.getElementById("wl-grid").addEventListener("click", (e) => {
    let removeBtn = e.target.closest(".wl-card-remove");
    if (!removeBtn) return;

    let card = removeBtn.closest(".wl-card");
    card.remove();
    savedTotalCount--;
    savedgainersCount--;
    savedlosersCount--;
    savedTotal.textContent = savedTotalCount;
    savedgainers.textContent = savedgainersCount;
    savedlosers.textContent = savedlosersCount;
    wlbadge.textContent = savedTotalCount;
});

// Sorting feature
//1. SORT VIA NAME
