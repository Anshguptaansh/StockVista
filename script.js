// ═══════════════════════════════════════════════════════════
//  StockPulse — Dashboard Page Logic (script.js)
//  Uses shared functions from api.js (fetchStockData, findMetric, checkMarketStatus)
// ═══════════════════════════════════════════════════════════

let maindata;
let companynameinp = document.getElementById("company-input");
let searchbtn = document.getElementById("search-btn");
let compname = document.getElementById("company-name");
let compindustry = document.getElementById("company-industry");
let compsector = document.getElementById("company-sector");
let complogo = document.getElementById("company-logo");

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

// COMAPANY PERFORMANCE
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
let peermainbox = document.getElementsByClassName("peer-name-main");

// SHAREHOLDING PATTERN


// MAIN CODE
searchbtn.addEventListener("click", () => {
    let companyname = companynameinp.value.trim();
    if (!companyname) {
        alert("Please enter a company name.");
        return;
    }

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
                if (sd.percentChange > 0) {
                    changemain.classList.remove("negative");
                    changemain.classList.add("positive");
                } else if (sd.percentChange < 0) {
                    changemain.classList.remove("positive");
                    changemain.classList.add("negative");
                    changemain.querySelector('svg').classList.add("rotate");
                }
                // API has: close, high, low, price — but NO "open"
                bsestockopen.textContent = `₹${sd.open || 'N/A'}`;
                bsestockclose.textContent = `₹${sd.close || 'N/A'}`;
                bsestockhigh.textContent = `₹${sd.high || 'N/A'}`;
                bsestocklow.textContent = `₹${sd.low || 'N/A'}`;

                // Update NSE information
                nseprice.textContent = `₹${maindata.currentPrice.NSE}`;
                nsechange.textContent = `(${sd.percentChange}%)`;
                if (sd.percentChange > 0) {
                    changense.classList.remove("negative");
                    changense.classList.add("positive");
                } else if (sd.percentChange < 0) {
                    changense.classList.remove("positive");
                    changense.classList.add("negative");
                    changense.querySelector('svg').classList.add("rotate");
                }
                nsestockopen.textContent = `₹${sd.open || 'N/A'}`;
                nsestockclose.textContent = `₹${sd.close || 'N/A'}`;
                nsestockhigh.textContent = `₹${sd.high || 'N/A'}`;
                nsestocklow.textContent = `₹${sd.low || 'N/A'}`;

                // ─── Key Metrics from stockDetailsReusableData ───
                marketcap.textContent = `₹${sd.marketCap || 'N/A'}`;
                peratio.textContent = sd.sectorPriceToEarningsValueRatio || 'N/A';  // Sector P/E
                dividendyeild.textContent = `${sd.currentDividendYieldCommonStockPrimaryIssueLTM || 'N/A'}%`;
                high52.textContent = `₹${sd.yhigh || 'N/A'}`;
                low52.textContent = `₹${sd.ylow || 'N/A'}`;

                // ─── Key Metrics using .find() from keyMetrics arrays ───
                let perShareData = maindata.keyMetrics.persharedata;
                let mgmtData = maindata.keyMetrics.mgmtEffectiveness;

                bookvalue.textContent = `₹${findMetric(perShareData, "bookvaluepershare")}`;
                EPS.textContent = `₹${findMetric(perShareData, "epsincludingextraordinary")}`;
                ROE.textContent = `${findMetric(mgmtData, "returnonaverageequity")}%`;
                ROCE.textContent = `${findMetric(mgmtData, "returnoninvestment")}%`;  // ROI label

                // Remaining fields sourced from stockDetailsReusableData
                facevalue.textContent = sd.totalDebtPerTotalEquityMostRecentQuarter || 'N/A';  // Debt/Equity
                foundedyear.textContent = sd.FiscalYear || 'N/A';
                sharevolume.textContent = sd.NetIncome || 'N/A';  // Net Income

                checkMarketStatus();


                // MANAGEMENT 
                let officerlist = maindata.companyProfile.officers.officer.length;
                let n = 0;

                while (n < officerlist) {
                    let name1first = maindata.companyProfile.officers.officer[n].firstName;
                    let name1last = maindata.companyProfile.officers.officer[n].lastName;
                    let mainrole = maindata.companyProfile.officers.officer[n].title.abbr1;
                    let fullrole = maindata.companyProfile.officers.officer[n].title.Value;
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

                // ABOUT SECTION
                abouttext.innerHTML = maindata.companyProfile.companyDescription;
                bsecode.innerHTML = maindata.companyProfile.exchangeCodeBse;
                nsesymbol.innerHTML = maindata.companyProfile.exchangeCodeBse;
                ISIN.innerHTML = maindata.companyProfile.isInId;
                riskcat.innerHTML = maindata.riskMeter.categoryName;
                stddev.innerHTML = maindata.riskMeter.stdDev;

                // PEER COMPANY LIST 
                let peers = maindata.companyProfile?.peerCompanyList || [];
                let peercomlist = peers.length;
                let m = 0;

                // peermainbox is an HTMLCollection; we want the first matching element
                let peerTableBody = peermainbox?.[0];
                if (peerTableBody) peerTableBody.innerHTML = "";

                while (m < peercomlist) {
                    let peer = peers[m] || {};

                    let compititorname = peer.companyName || "—";
                    let compitlogo = peer.imageUrl || "";
                    let CMP = peer.price ?? "—";
                    let perchange = peer.percentChange ?? "—";
                    let marketcap = peer.marketCap ?? "—";
                    let p2e = peer.priceToEarningsValueRatio ?? "—";

                    let changeNum = typeof peer.percentChange === "number" ? peer.percentChange : Number(peer.percentChange);
                    let changeClass = Number.isFinite(changeNum) && changeNum >= 0 ? "positive" : "negative";
                    let changeText = Number.isFinite(changeNum) ? `${changeNum >= 0 ? "+" : ""}${changeNum}%` : perchange;

                    let peertem = `
                        <tr>
                            <td class="peer-name">
                                ${compitlogo ? `<img src="${compitlogo}" alt="${compititorname} logo">` : ""}
                                <span class="peer-company">${compititorname}</span>
                            </td>
                            <td class="mono">${CMP}</td>
                            <td class="change ${changeClass}">${changeText}</td>
                            <td class="mono">${marketcap}</td>
                            <td class="mono">${p2e}</td>
                        </tr>
                    `.trim();

                    if (peerTableBody) peerTableBody.insertAdjacentHTML("beforeend", peertem);
                    m += 1;
                }

            } else {
                alert('Company does not exist.');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Error fetching stock data.');
        });
});