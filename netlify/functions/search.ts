import type { Context } from '@netlify/functions';
import YahooFinance from 'yahoo-finance2';

const yahooFinance = new YahooFinance({
  suppressNotices: ['yahooSurvey'],
});

const US_EXCHANGES = new Set([
  'NMS',
  'NYQ',
  'ASE',
  'NGM',
  'NCM',
  'PCX',
  'BTS',
  'BATS',
  'NASDAQ',
  'NYSE',
  'AMEX',
  'NYE',
  'NYS',
  'NAS',
]);

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=120',
    },
  });
}

export default async function handler(req: Request, _context: Context): Promise<Response> {
  try {
    const url = new URL(req.url);
    const q = (url.searchParams.get('q') || '').trim();
    if (!q) {
      return jsonResponse({ results: [] });
    }

    const res: any = await yahooFinance.search(q, {
      quotesCount: 14,
      newsCount: 0,
    });

    const quotes: any[] = Array.isArray(res?.quotes) ? res.quotes : [];
    const results = quotes
      .filter((item) => {
        if (!item?.symbol || typeof item.symbol !== 'string') return false;
        const sym = item.symbol.toUpperCase();
        // Exclude non-US dotted tickers (e.g. .BK, .L, .CO, .TO)
        if (sym.includes('.') || sym.includes('=')) return false;
        const qt = String(item.quoteType || '').toUpperCase();
        if (qt !== 'EQUITY') return false;
        const exch = String(item.exchange || '').toUpperCase();
        return !exch || US_EXCHANGES.has(exch);
      })
      .slice(0, 8)
      .map((item) => ({
        symbol: String(item.symbol).toUpperCase(),
        shortName: item.shortname || item.longname || item.symbol,
        longName: item.longname || item.shortname || item.symbol,
        exchange: item.exchDisp || item.exchange || 'US',
        quoteType: item.quoteType || 'EQUITY',
      }));

    return jsonResponse({ results });
  } catch (err: any) {
    return jsonResponse(
      { error: 'ไม่สามารถค้นหาชื่อหุ้นได้ชั่วคราว', detail: err?.message || String(err), results: [] },
      500
    );
  }
}
