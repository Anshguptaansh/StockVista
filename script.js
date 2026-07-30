// ═══════════════════════════════════════════════════════════
//  StockVista — Dashboard Page Logic (script.js)
//  Uses shared functions from api.js (fetchStockData, findMetric, checkMarketStatus)
// ═══════════════════════════════════════════════════════════

let maindata;
let companynameinp = document.getElementById("company-input");
let searchbtn = document.getElementById("search-btn");
let compname = document.getElementById("company-name");
let compindustry = document.getElementById("company-industry");
let compsector = document.getElementById("company-sector");
let complogo = document.getElementById("company-logo");
let compticker = document.getElementById("company-ticker");

// BSE SECTION 
let bseprice = document.getElementById("bse-price");
let bsechange = document.getElementById("bse-change");
let bsestockopen = document.getElementById("bsestock-open");
let bsestockclose = document.getElementById("bse-prev");
let bsestockhigh = document.getElementById("bse-high");
let bsestocklow = document.getElementById("bse-low");
let changemain = document.getElementById("changemain");

// NSE PRICE SECTION
let nseprice = document.getElementById("nse-price");
let nsechange = document.getElementById("nse-change");
let nsestockopen = document.getElementById("nse-open");
let nsestockclose = document.getElementById("nse-prev");
let nsestockhigh = document.getElementById("nse-high");
let nsestocklow = document.getElementById("nse-low");
let changense = document.getElementById("main-nse-change");

// COMPANY PERFORMANCE
let marketcap = document.getElementById("market-cap");
let peratio = document.getElementById("pe-ratio");
let bookvalue = document.getElementById("book-value");
let dividendyeild = document.getElementById("dividend-yield");
let ROCE = document.getElementById("roce");
let ROE = document.getElementById("roe");
let foundedyear = document.getElementById("founded");
let facevalue = document.getElementById("face-value");
let EPS = document.getElementById("eps");
let high52 = document.getElementById("wk-high");
let low52 = document.getElementById("wk-low");
let sharevolume = document.getElementById("volume");

// MANAGEMENT 
let manbox = document.getElementById("management-list");

// ABOUT THE COMPANY
let abouttext = document.getElementById("about-text");
let bsecode = document.getElementById("about-bse-code");
let nsesymbol = document.getElementById("about-nse-symbol");
let ISIN = document.getElementById("isin");
let stddev = document.getElementById("std_dev");
let riskcat = document.getElementById("cate_name");

// PEER COMPANIES 
let peertablebody = document.querySelector("#peers-table tbody");
let peercount = document.getElementById("peer-count");

// SHAREHOLDING PATTERN
let sharePromoter = document.getElementById("share-promoter");
let shareFii = document.getElementById("share-fii");
let shareDii = document.getElementById("share-dii");
let sharePublic = document.getElementById("share-public");

// ═══════════════════════════════════════════════════
//  TOAST NOTIFICATION SYSTEM
// ═══════════════════════════════════════════════════
function showToast(message, type = "info") {
    // Remove existing toasts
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

    // Trigger animation
    requestAnimationFrame(() => toast.classList.add("show"));

    // Auto-dismiss after 4s
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// ═══════════════════════════════════════════════════
//  LOADING STATE
// ═══════════════════════════════════════════════════
function setLoading(isLoading) {
    let resultsContainer = document.getElementById("results-container");

    if (isLoading) {
        searchbtn.classList.add("loading");
        searchbtn.disabled = true;

        // Show loading overlay on results
        let loader = document.getElementById("loading-overlay");
        if (!loader) {
            loader = document.createElement("div");
            loader.id = "loading-overlay";
            loader.className = "loading-overlay";
            loader.innerHTML = `
                <div class="loading-spinner">
                    <div class="spinner-ring"></div>
                    <span class="loading-text">Fetching data...</span>
                </div>
            `;
            resultsContainer.prepend(loader);
        }
        loader.classList.add("active");
    } else {
        searchbtn.classList.remove("loading");
        searchbtn.disabled = false;

        let loader = document.getElementById("loading-overlay");
        if (loader) {
            loader.classList.remove("active");
            setTimeout(() => loader.remove(), 300);
        }
    }
}

// ═══════════════════════════════════════════════════
//  MAIN SEARCH LOGIC
// ═══════════════════════════════════════════════════
function performSearch(companyname) {
    if (!companyname) {
        showToast("Please enter a company name.", "error");
        return;
    }

    setLoading(true);

    // Filter out current company from query list
    peerQueries = peerQueries.filter(q => !currentName.includes(q.toLowerCase()) && !q.toLowerCase().includes(currentName));

    // Fetch peer quotes sequentially with 150ms delay to prevent rate limits
    peerQueries.reduce((promiseChain, q) => {
        return promiseChain.then(results => {
            return new Promise(resolve => {
                fetchStockData(q)
                    .then(res => { if (res) results.push(res); })
                    .catch(() => { })
                    .finally(() => {
                        setTimeout(() => resolve(results), 150);
                    });
            });
        });
    }, Promise.resolve([])).then(results => {
        let validPeers = results.filter(p => p && p.companyName);

    fetchStockData(companyname)
        .then(data => {
            maindata = data;
            console.log("API Response:", data);

            let stockName = maindata.companyName;
            let userInput = companyname.toLowerCase();
            let apiName = stockName.toLowerCase();

            if (apiName.includes(userInput) || userInput.includes(apiName)) {
                companynameinp.value = "";
                document.getElementById("management-list").innerHTML = "";
                compname.textContent = maindata.companyName;
                compindustry.textContent = maindata.industry;
                compsector.textContent = maindata.sector;
                complogo.textContent = maindata.companyName[0].toUpperCase();

                let sd = maindata.stockDetailsReusableData; // shorthand

                // Update BSE information
                bseprice.textContent = `₹${maindata.currentPrice.BSE}`;
                bsechange.textContent = `(${sd.percentChange}%)`;
                // Reset classes first
                changemain.classList.remove("positive", "negative");
                let bseSvg = changemain.querySelector('svg');
                if (bseSvg) bseSvg.classList.remove("rotate");

                if (sd.percentChange > 0) {
                    changemain.classList.add("positive");
                } else if (sd.percentChange < 0) {
                    changemain.classList.add("negative");
                    if (bseSvg) bseSvg.classList.add("rotate");
                }
                bsestockopen.textContent = `₹${sd.open || 'N/A'}`;
                bsestockclose.textContent = `₹${sd.close || 'N/A'}`;
                bsestockhigh.textContent = `₹${sd.high || 'N/A'}`;
                bsestocklow.textContent = `₹${sd.low || 'N/A'}`;

                // Update NSE information
                nseprice.textContent = `₹${maindata.currentPrice.NSE}`;
                nsechange.textContent = `(${sd.percentChange}%)`;
                // Reset classes first
                changense.classList.remove("positive", "negative");
                let nseSvg = changense.querySelector('svg');
                if (nseSvg) nseSvg.classList.remove("rotate");

                if (sd.percentChange > 0) {
                    changense.classList.add("positive");
                } else if (sd.percentChange < 0) {
                    changense.classList.add("negative");
                    if (nseSvg) nseSvg.classList.add("rotate");
                }
                nsestockopen.textContent = `₹${sd.open || 'N/A'}`;
                nsestockclose.textContent = `₹${sd.close || 'N/A'}`;
                nsestockhigh.textContent = `₹${sd.high || 'N/A'}`;
                nsestocklow.textContent = `₹${sd.low || 'N/A'}`;

                // ─── Key Metrics from stockDetailsReusableData ───
                marketcap.textContent = `₹${sd.marketCap || 'N/A'}`;
                peratio.textContent = sd.sectorPriceToEarningsValueRatio || 'N/A';
                dividendyeild.textContent = `${sd.currentDividendYieldCommonStockPrimaryIssueLTM || 'N/A'}%`;
                high52.textContent = `₹${sd.yhigh || 'N/A'}`;
                low52.textContent = `₹${sd.ylow || 'N/A'}`;

                // ─── Key Metrics using .find() from keyMetrics arrays ───
                let perShareData = maindata.keyMetrics.persharedata;
                let mgmtData = maindata.keyMetrics.mgmtEffectiveness;

                bookvalue.textContent = `₹${findMetric(perShareData, "bookvaluepershare")}`;
                EPS.textContent = `₹${findMetric(perShareData, "epsincludingextraordinary")}`;
                ROE.textContent = `${findMetric(mgmtData, "returnonaverageequity")}%`;
                ROCE.textContent = `${findMetric(mgmtData, "returnoninvestment")}%`;

                // Remaining fields sourced from stockDetailsReusableData
                facevalue.textContent = sd.totalDebtPerTotalEquityMostRecentQuarter || 'N/A';
                foundedyear.textContent = sd.FiscalYear || 'N/A';
                sharevolume.textContent = sd.NetIncome || 'N/A';

                checkMarketStatus();

                // ─── MANAGEMENT ───
                let officers = maindata.companyProfile.officers.officer;
                let officerCount = officers.length;
                let n = 0;

                while (n < officerCount) {
                    let name1first = officers[n].firstName;
                    let name1last = officers[n].lastName;
                    let mainrole = officers[n].title.abbr1;
                    let fullrole = officers[n].title.Value;
                    let avatar = name1first[0] + name1last[0];

                    let mantemp = `
                     <div class="person-card">
                        <div class="person-avatar" aria-hidden="true">${avatar}</div>
                        <div class="person-info">
                            <span class="person-name">${name1first + ` ` + name1last}</span>
                            <span class="person-role">${mainrole}</span>
                        </div>
                        <span class="role-full">${fullrole}</span>
                    </div>
                    `.trim();

                    manbox.insertAdjacentHTML("beforeend", mantemp);
                    n += 1;
                }

                // ─── ABOUT SECTION ───
                abouttext.innerHTML = maindata.companyProfile.companyDescription;
                bsecode.innerHTML = maindata.companyProfile.exchangeCodeBse;
                // FIX: Use NSE symbol field, not BSE code again
                nsesymbol.innerHTML = maindata.companyProfile.exchangeCodeNse || maindata.companyProfile.nseSymbol || maindata.companyProfile.exchangeCodeBse;
                ISIN.innerHTML = maindata.companyProfile.isInId;
                riskcat.innerHTML = maindata.riskMeter.categoryName;
                stddev.innerHTML = maindata.riskMeter.stdDev;

                // ─── PEER COMPANIES ───
                renderPeerCompanies(maindata);

                // ─── SHAREHOLDING PATTERN ───
                renderShareholding(maindata);

                // Smooth scroll to results
                document.getElementById("company-header").scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

                showToast(`Loaded data for ${maindata.companyName}`, "success");

            } else {
                showToast("Company does not exist. Try a different name.", "error");
            }

            setLoading(false);
        })
        .catch(error => {
            console.error('Error:', error);
            showToast("Error fetching stock data. Please try again.", "error");
            setLoading(false);
        });
}

// ═══════════════════════════════════════════════════
//  PEER COMPANIES RENDERING
// ═══════════════════════════════════════════════════
function renderPeerCompanies(data) {
    if (!peertablebody) return;

    peertablebody.innerHTML = `<tr><td colspan="5" style="text-align:center; color: var(--text-muted); padding: 18px;">Loading peer companies...</td></tr>`;

    let sector = (data.sector || data.industry || "").toLowerCase();
    let currentName = (data.companyName || "").toLowerCase();

    let peerQueries = [];
    if (/it|tech|software|computer/i.test(sector)) {
        peerQueries = ["TCS", "Infosys", "Wipro", "HCL Tech"];
    } else if (/bank|finan|credit|loan/i.test(sector)) {
        peerQueries = ["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank"];
    } else if (/energy|oil|refin|gas|coal|power/i.test(sector)) {
        peerQueries = ["Coal India", "Reliance", "ONGC", "BPCL"];
    } else if (/auto|motor|vehicle/i.test(sector)) {
        peerQueries = ["Tata Motors", "Mahindra & Mahindra", "Maruti Suzuki", "Bajaj Auto"];
    } else if (/pharma|health|drug/i.test(sector)) {
        peerQueries = ["Cipla", "Sun Pharma", "Dr Reddys"];
    } else if (/fmcg|consumer|food/i.test(sector)) {
        peerQueries = ["Hindustan Unilever", "ITC", "Nestle India", "Britannia"];
    } else {
        peerQueries = ["TCS", "Reliance", "HDFC Bank", "Infosys"];
    }

    peerQueries = peerQueries.filter(q => !currentName.includes(q.toLowerCase()) && !q.toLowerCase().includes(currentName));

    peerQueries.reduce((promiseChain, q) => {
        return promiseChain.then(results => {
            return new Promise(resolve => {
                fetchStockData(q)
                    .then(res => { if (res) results.push(res); })
                    .catch(() => { })
                    .finally(() => {
                        setTimeout(() => resolve(results), 150);
                    });
            });
        });
    }, Promise.resolve([])).then(results => {
        let validPeers = results.filter(p => p && p.companyName);

        if (validPeers.length === 0) {
            peercount.textContent = "0 peers";
            peertablebody.innerHTML = `<tr><td colspan="5" style="text-align:center; color: var(--text-muted); padding: 24px;">No peer data available</td></tr>`;
            return;
        }

        peercount.textContent = `${validPeers.length} peers`;
        peertablebody.innerHTML = "";

        validPeers.forEach(peer => {
            let sd = peer.stockDetailsReusableData || {};
            let peerName = peer.companyName;
            let peerCMP = peer.currentPrice?.NSE || peer.currentPrice?.BSE || "N/A";
            let changeVal = parseFloat(sd.percentChange || 0);
            let changeClass = changeVal >= 0 ? "positive" : "negative";
            let changeStr = changeVal >= 0 ? `+${changeVal.toFixed(2)}%` : `${changeVal.toFixed(2)}%`;
            let peerMCap = sd.marketCap ? `₹${sd.marketCap}` : "N/A";
            let peerPE = sd.sectorPriceToEarningsValueRatio || "N/A";

            let initials = getInitials(peerName);

            let trElem = document.createElement('tr');
            trElem.style.cursor = "pointer";
            trElem.title = `Click to view ${peerName}`;
            trElem.innerHTML = `
                <td class="peer-name">
                    <span class="peer-logo">${initials}</span>
                    ${peerName}
                </td>
                <td class="mono">₹${peerCMP}</td>
                <td class="change ${changeClass}">${changeStr}</td>
                <td class="mono">${peerMCap}</td>
                <td class="mono">${peerPE}</td>
            `;

            trElem.addEventListener("click", () => {
                companynameinp.value = peerName;
                performSearch(peerName);
            });

            peertablebody.appendChild(trElem);
        });
    }).catch(() => {
        peercount.textContent = "0 peers";
        peertablebody.innerHTML = `<tr><td colspan="5" style="text-align:center; color: var(--text-muted); padding: 24px;">Unable to load peers</td></tr>`;
    });
}

// ═══════════════════════════════════════════════════
//  SHAREHOLDING PATTERN RENDERING
// ═══════════════════════════════════════════════════
function renderShareholding(data) {
    let sh = data.shareholding || data.shareholdingPattern || null;
    if (!sh) return;

    function getHoldingValue(keywords) {
        if (Array.isArray(sh)) {
            let item = sh.find(x => {
                let name = (x.displayName || x.categoryName || '').toLowerCase();
                return keywords.some(k => name.includes(k));
            });
            if (item && Array.isArray(item.categories) && item.categories.length > 0) {
                let lastCat = item.categories[item.categories.length - 1];
                return parseFloat(lastCat.percentage || 0).toFixed(2);
            }
        } else if (typeof sh === 'object') {
            for (let k of keywords) {
                if (sh[k] !== undefined && sh[k] !== null) return parseFloat(sh[k]).toFixed(2);
            }
        }
        return null;
    }

    let promoter = getHoldingValue(['promoter']);
    let fii = getHoldingValue(['fii', 'fpi', 'foreign']);
    let dii = getHoldingValue(['mutual', 'mf', 'dii', 'domestic', 'insurance']);
    let publicVal = getHoldingValue(['other', 'public', 'retail']);

    if (promoter !== null && sharePromoter) {
        sharePromoter.textContent = `${promoter}%`;
        let card = sharePromoter.closest('.share-card');
        let bar = card ? card.querySelector('.share-bar') : null;
        if (bar) bar.style.setProperty('--fill', `${promoter}%`);
    }

    if (fii !== null && shareFii) {
        shareFii.textContent = `${fii}%`;
        let card = shareFii.closest('.share-card');
        let bar = card ? card.querySelector('.share-bar') : null;
        if (bar) bar.style.setProperty('--fill', `${fii}%`);
    }

    if (dii !== null && shareDii) {
        shareDii.textContent = `${dii}%`;
        let card = shareDii.closest('.share-card');
        let bar = card ? card.querySelector('.share-bar') : null;
        if (bar) bar.style.setProperty('--fill', `${dii}%`);
    }

    if (publicVal !== null && sharePublic) {
        sharePublic.textContent = `${publicVal}%`;
        let card = sharePublic.closest('.share-card');
        let bar = card ? card.querySelector('.share-bar') : null;
        if (bar) bar.style.setProperty('--fill', `${publicVal}%`);
    }
}

// ═══════════════════════════════════════════════════
//  EVENT LISTENERS
// ═══════════════════════════════════════════════════

// Search button click
searchbtn.addEventListener("click", () => {
    let companyname = companynameinp.value.trim();
    performSearch(companyname);
});

// Enter key on search input
companynameinp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        let companyname = companynameinp.value.trim();
        performSearch(companyname);
    }
});

// Popular suggestion chips
document.querySelectorAll(".suggestion-chip").forEach(chip => {
    chip.addEventListener("click", () => {
        let name = chip.textContent.trim();
        companynameinp.value = name;
        performSearch(name);
    });
});

// Auto search on page load: check URL query parameter or load default featured company
document.addEventListener("DOMContentLoaded", () => {
    let urlParams = new URLSearchParams(window.location.search);
    let query = urlParams.get("search") || "Reliance Industries";
    companynameinp.value = query;
    performSearch(query);
});