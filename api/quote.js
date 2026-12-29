// api/quote.js — Vercel Serverless Function proxy for BaseDesk Swap (0x API v2)
export default async function handler(req, res) {
  // Izinkan CORS jika diakses dari domain frontend yang sama / berbeda
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }

  const { sellToken, buyToken, sellAmount, taker, chainId = '8453' } = req.query;

  if (!sellToken || !buyToken || !sellAmount) {
    return res.status(400).json({
      error: 'Missing required query parameters: sellToken, buyToken, and sellAmount.'
    });
  }

  const apiKey = process.env.ZEROX_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'ZEROX_API_KEY is not configured in Vercel Environment Variables.'
    });
  }

  try {
    const params = new URLSearchParams({
      chainId: String(chainId),
      sellToken: String(sellToken),
      buyToken: String(buyToken),
      sellAmount: String(sellAmount),
      ...(taker ? { taker: String(taker) } : {})
    });

    const response = await fetch(
      `https://api.0x.org/swap/allowance-holder/quote?${params.toString()}`,
      {
        headers: {
          '0x-api-key': apiKey,
          '0x-version': 'v2'
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.reason || data.message || '0x API request failed',
        details: data
      });
    }

    return res.status(200).json({
      buyAmount: data.buyAmount,
      tx: data.transaction || null,
      source: '0x API v2 (Base)',
      raw: {
        liquidityAvailable: data.liquidityAvailable,
        totalNetworkFee: data.totalNetworkFee
      }
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
