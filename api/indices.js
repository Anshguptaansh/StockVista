// ═══════════════════════════════════════════════════════════
//  StockVista — Twelve Data Indices Proxy (api/indices.js)
//  Fetches NIFTY 50, SENSEX, BANK NIFTY & NIFTY IT in ONE call
//  Server-side cache: 5 minutes TTL to minimize API usage
// ═══════════════════════════════════════════════════════════

const cache = { data: null, timestamp: 0 };
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes — keeps us well within free-tier limits

// Twelve Data symbols for Indian indices
const SYMBOLS = "NSEI,BSESN,NSEBANK,CNXIT";

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    const now = Date.now();

    // Serve from warm cache if fresh
    if (cache.data && (now - cache.timestamp < CACHE_TTL)) {
        res.setHeader('X-Cache', 'HIT');
        return res.status(200).json(cache.data);
    }

    const apiKey = process.env.TWELVEDATA_API_KEY || "";
    if (!apiKey) {
        return res.status(500).json({ error: "TWELVEDATA_API_KEY is not configured." });
    }

    try {
        const apiRes = await fetch(
            `https://api.twelvedata.com/quote?symbol=${SYMBOLS}&apikey=${apiKey}`
        );

        if (apiRes.status === 429) {
            // Rate limited — serve stale cache if available
            if (cache.data) {
                res.setHeader('X-Cache', 'STALE');
                return res.status(200).json(cache.data);
            }
            return res.status(429).json({ error: 'Twelve Data rate limit reached. Please wait.' });
        }

        if (!apiRes.ok) {
            if (cache.data) {
                res.setHeader('X-Cache', 'STALE');
                return res.status(200).json(cache.data);
            }
            return res.status(apiRes.status).json({ error: `Twelve Data returned status ${apiRes.status}` });
        }

        const data = await apiRes.json();
        cache.data = data;
        cache.timestamp = now;

        res.setHeader('X-Cache', 'MISS');
        return res.status(200).json(data);
    } catch (error) {
        if (cache.data) {
            return res.status(200).json(cache.data);
        }
        return res.status(500).json({ error: error.message });
    }
}
