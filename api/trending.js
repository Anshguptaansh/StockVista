const cache = new Map();
const CACHE_TTL = 60 * 1000; // 60 seconds cache for trending feed

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    const cacheKey = 'trending_feed';
    const now = Date.now();

    if (cache.has(cacheKey)) {
        const cached = cache.get(cacheKey);
        if (now - cached.timestamp < CACHE_TTL) {
            res.setHeader('X-Cache', 'HIT');
            return res.status(200).json(cached.data);
        }
    }

    const apiKey = process.env.INDIAN_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: 'INDIAN_API_KEY is not configured.' });
    }

    try {
        const apiRes = await fetch('https://stock.indianapi.in/trending', {
            headers: {
                'X-Api-Key': apiKey
            }
        });

        if (apiRes.status === 429) {
            if (cache.has(cacheKey)) {
                res.setHeader('X-Cache', 'STALE');
                return res.status(200).json(cache.get(cacheKey).data);
            }
            return res.status(429).json({ error: 'Upstream API rate limit reached. Please wait a moment.' });
        }

        if (!apiRes.ok) {
            return res.status(apiRes.status).json({ error: `Upstream API returned status ${apiRes.status}` });
        }

        const data = await apiRes.json();
        cache.set(cacheKey, { timestamp: now, data });

        res.setHeader('X-Cache', 'MISS');
        return res.status(200).json(data);
    } catch (error) {
        if (cache.has(cacheKey)) {
            return res.status(200).json(cache.get(cacheKey).data);
        }
        return res.status(500).json({ error: error.message });
    }
}
