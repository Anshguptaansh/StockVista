export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    // Read secret API key from Vercel Environment Variables
    const apiKey = process.env.INDIAN_API_KEY || "sk-live-m1UzmDYy6fHaaGKSKh7ByUYmvPhi7uqcTw8lODkD";

    try {
        const apiRes = await fetch('https://stock.indianapi.in/trending', {
            headers: {
                'X-Api-Key': apiKey
            }
        });

        if (!apiRes.ok) {
            return res.status(apiRes.status).json({ error: `Upstream API returned status ${apiRes.status}` });
        }

        const data = await apiRes.json();
        return res.status(200).json(data);
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}
