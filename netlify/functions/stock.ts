import type { Context } from '@netlify/functions';
import YahooFinance from 'yahoo-finance2';

const yahooFinance = new YahooFinance({
  suppressNotices: ['yahooSurvey'],
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': status === 200 ? 'public, max-age=30' : 'no-store',
    },
  });
}

function num(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (v && typeof v === 'object' && 'raw' in (v as any)) {
    const raw = (v as any).raw;
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  }
  return null;
}

function calcCagr(firstVal: number | null, lastVal: number | null, years: number): number | null {
  if (
    firstVal === null ||
    lastVal === null ||
    years <= 0 ||
    firstVal <= 0 ||
    lastVal <= 0
  ) {
    return null;
  }
  return (Math.pow(lastVal / firstVal, 1 / years) - 1) * 100;
}

interface RawAnnualEntry {
  year: string;
  revenue: number | null;
  netIncome: number | null;
  grossProfit: number | null;
  operatingCashFlow: number | null;
  capex: number | null;
  freeCashFlow: number | null;
  totalAssets: number | null;
  totalDebt: number | null;
  cashAndEquiv: number | null;
  stockholdersEquity: number | null;
}

export default async function handler(req: Request, _context: Context): Promise<Response> {
  try {
    const url = new URL(req.url);
    const rawTicker = (url.searchParams.get('ticker') || '').trim().toUpperCase();

    if (!rawTicker || !/^[A-Z0-9-]{1,10}$/.test(rawTicker)) {
      return jsonResponse(
        { error: 'กรุณากรอกสัญลักษณ์หุ้นสหรัฐฯ ให้ถูกต้อง (เช่น NVO, AAPL, MSFT, NVDA, BRK-B)' },
        400
      );
    }

    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    const sixYearsAgo = new Date();
    sixYearsAgo.setFullYear(sixYearsAgo.getFullYear() - 6);

    const [summaryRes, tsRes, chartRes, newsRes] = await Promise.allSettled([
      yahooFinance.quoteSummary(rawTicker, {
        modules: [
          'price',
          'summaryDetail',
          'assetProfile',
          'financialData',
          'defaultKeyStatistics',
          'earnings',
        ],
      }),
      yahooFinance.fundamentalsTimeSeries(rawTicker, {
        period1: sixYearsAgo.toISOString().slice(0, 10),
        type: 'annual',
        module: 'all',
      }),
      yahooFinance.chart(rawTicker, {
        period1: oneYearAgo.toISOString().slice(0, 10),
        interval: '1wk',
      }),
      yahooFinance.search(rawTicker, { quotesCount: 0, newsCount: 6 }),
    ]);

    if (summaryRes.status === 'rejected' || !summaryRes.value?.price) {
      return jsonResponse(
        {
          error: `ไม่พบข้อมูลหุ้น "${rawTicker}" ในตลาดหุ้นสหรัฐฯ กรุณาตรวจสอบ Ticker อีกครั้ง`,
          detail: summaryRes.status === 'rejected' ? summaryRes.reason?.message : undefined,
        },
        404
      );
    }

    const summary: any = summaryRes.value;
    const priceMod = summary.price || {};
    const detailMod = summary.summaryDetail || {};
    const profileMod = summary.assetProfile || {};
    const finMod = summary.financialData || {};
    const statsMod = summary.defaultKeyStatistics || {};
    const earningsMod = summary.earnings || {};

    const quoteCurrency = String(priceMod.currency || 'USD').toUpperCase();
    const financialCurrency = String(finMod.financialCurrency || quoteCurrency || 'USD').toUpperCase();

    // Convert ADR foreign reporting currency (e.g. DKK for NVO, TWD for TSM, EUR for ASML) -> USD
    let fxRateToUsd = 1;
    if (financialCurrency && financialCurrency !== 'USD') {
      try {
        const fxQuote: any = await yahooFinance.quote(`${financialCurrency}USD=X`);
        const rate = num(fxQuote?.regularMarketPrice);
        if (rate && rate > 0) {
          fxRateToUsd = rate;
        }
      } catch {
        // fallback 1 if FX pair unavailable
      }
    }

    const toUsd = (val: number | null): number | null =>
      val === null ? null : val * fxRateToUsd;

    const currentPrice =
      num(priceMod.regularMarketPrice) ?? num(finMod.currentPrice) ?? 0;
    if (!currentPrice || currentPrice <= 0) {
      return jsonResponse(
        { error: `ไม่สามารถดึงราคาตลาดปัจจุบันของหุ้น "${rawTicker}" ได้` },
        404
      );
    }

    const chartQuotes: any[] =
      chartRes.status === 'fulfilled' && Array.isArray((chartRes.value as any)?.quotes)
        ? (chartRes.value as any).quotes
        : [];

    const priceHistory = chartQuotes
      .filter((q) => q?.date && typeof q.close === 'number' && Number.isFinite(q.close))
      .map((q) => ({
        date: new Date(q.date).toISOString().slice(0, 10),
        close: Number(q.close.toFixed(2)),
      }));

    // Append current market price if latest chart point is older
    if (priceHistory.length > 0) {
      const todayStr = new Date().toISOString().slice(0, 10);
      const lastPt = priceHistory[priceHistory.length - 1];
      if (lastPt.date !== todayStr && Math.abs(lastPt.close - currentPrice) > 0.01) {
        priceHistory.push({ date: todayStr, close: Number(currentPrice.toFixed(2)) });
      }
    }

    const chartHigh = priceHistory.reduce((acc, p) => Math.max(acc, p.close), currentPrice);
    const chartLow = priceHistory.reduce((acc, p) => Math.min(acc, p.close), currentPrice);

    const fiftyTwoWeekHigh = num(detailMod.fiftyTwoWeekHigh) ?? chartHigh;
    const fiftyTwoWeekLow = num(detailMod.fiftyTwoWeekLow) ?? chartLow;
    const dropFromHighPct =
      fiftyTwoWeekHigh > 0
        ? ((currentPrice - fiftyTwoWeekHigh) / fiftyTwoWeekHigh) * 100
        : 0;

    const marketCap = num(priceMod.marketCap) ?? 0;
    const sharesStat = num(statsMod.sharesOutstanding) ?? 0;
    // Crucial for ADRs: marketCap / currentPrice always equals exact US-listed ADR-equivalent shares
    const effectiveShares =
      marketCap > 0 && currentPrice > 0 ? marketCap / currentPrice : sharesStat;

    // --- Merge annual statements from earnings.financialsChart.yearly + fundamentalsTimeSeries ---
    const annualMap = new Map<string, RawAnnualEntry>();

    const upsertYear = (yearStr: string): RawAnnualEntry => {
      const existing = annualMap.get(yearStr);
      if (existing) return existing;
      const entry: RawAnnualEntry = {
        year: yearStr,
        revenue: null,
        netIncome: null,
        grossProfit: null,
        operatingCashFlow: null,
        capex: null,
        freeCashFlow: null,
        totalAssets: null,
        totalDebt: null,
        cashAndEquiv: null,
        stockholdersEquity: null,
      };
      annualMap.set(yearStr, entry);
      return entry;
    };

    // 1) Primary audited Net Revenue & Earnings from earnings.financialsChart.yearly
    // (Avoids IFRS/pharma gross-before-rebates distortion in operatingRevenue for stocks like NVO)
    const yearlyChart: any[] = earningsMod?.financialsChart?.yearly || [];
    for (const row of yearlyChart) {
      if (!row?.date) continue;
      const yearStr = String(row.date).slice(0, 4);
      if (!/^\d{4}$/.test(yearStr)) continue;
      const entry = upsertYear(yearStr);
      const rev = num(row.revenue);
      const earn = num(row.earnings);
      if (rev !== null) entry.revenue = rev;
      if (earn !== null) entry.netIncome = earn;
    }

    // 2) Full balance sheet, cash flow & income details from fundamentalsTimeSeries
    if (tsRes.status === 'fulfilled' && Array.isArray(tsRes.value)) {
      for (const row of tsRes.value as any[]) {
        if (!row?.date) continue;
        const d = new Date(row.date);
        if (Number.isNaN(d.getTime())) continue;
        const yearStr = String(d.getUTCFullYear());
        const entry = upsertYear(yearStr);

        const gp = num(row.grossProfit);
        const cor = num(row.costOfRevenue);
        // Prefer totalRevenue -> grossProfit + costOfRevenue -> operatingRevenue (only if revenue not already set from audited yearlyChart)
        const derivedRev =
          num(row.totalRevenue) ??
          (gp !== null && cor !== null && gp > 0 && cor >= 0 ? gp + cor : null) ??
          num(row.operatingRevenue);

        const ni =
          num(row.netIncome) ??
          num(row.netIncomeCommonStockholders) ??
          num(row.netIncomeContinuousOperations);
        const ocf = num(row.operatingCashFlow);
        const capex = num(row.capitalExpenditure);
        const fcf =
          num(row.freeCashFlow) ??
          (ocf !== null && capex !== null ? ocf - Math.abs(capex) : null);
        const assets = num(row.totalAssets);
        const debt = num(row.totalDebt);
        const cash =
          num(row.cashCashEquivalentsAndShortTermInvestments) ??
          num(row.cashAndCashEquivalents);
        const equity =
          num(row.stockholdersEquity) ??
          num(row.commonStockEquity) ??
          num(row.totalEquityGrossMinorityInterest);

        if (entry.revenue === null && derivedRev !== null) entry.revenue = derivedRev;
        if (entry.netIncome === null && ni !== null) entry.netIncome = ni;
        if (gp !== null) entry.grossProfit = gp;
        if (ocf !== null) entry.operatingCashFlow = ocf;
        if (capex !== null) entry.capex = Math.abs(capex);
        if (fcf !== null) entry.freeCashFlow = fcf;
        if (assets !== null) entry.totalAssets = assets;
        if (debt !== null) entry.totalDebt = debt;
        if (cash !== null) entry.cashAndEquiv = cash;
        if (equity !== null) entry.stockholdersEquity = equity;
      }
    }

    const sortedRaw = Array.from(annualMap.values())
      .filter((e) => e.revenue !== null && e.netIncome !== null)
      .sort((a, b) => Number(a.year) - Number(b.year))
      .slice(-4); // 4 most recent fiscal years (matching video 05/08)

    const annual = sortedRaw.map((e) => ({
      year: e.year,
      revenue: toUsd(e.revenue) ?? 0,
      netIncome: toUsd(e.netIncome) ?? 0,
      grossProfit: toUsd(e.grossProfit),
      operatingCashFlow: toUsd(e.operatingCashFlow),
      capex: toUsd(e.capex),
      freeCashFlow: toUsd(e.freeCashFlow),
    }));

    const latestRaw = sortedRaw[sortedRaw.length - 1];
    const oldestRaw = sortedRaw[0];
    const spanYears =
      sortedRaw.length >= 2
        ? Math.max(1, Number(latestRaw.year) - Number(oldestRaw.year))
        : 0;

    const revenueCagrPct =
      spanYears > 0 ? calcCagr(oldestRaw.revenue, latestRaw.revenue, spanYears) : null;
    const netIncomeCagrPct =
      spanYears > 0 ? calcCagr(oldestRaw.netIncome, latestRaw.netIncome, spanYears) : null;

    // Ratios & TTM metrics
    const grossMarginRaw = num(finMod.grossMargins);
    const grossMarginPct =
      grossMarginRaw !== null
        ? grossMarginRaw * 100
        : latestRaw?.grossProfit && latestRaw.revenue
        ? (latestRaw.grossProfit / latestRaw.revenue) * 100
        : null;

    const profitMarginRaw = num(finMod.profitMargins);
    const netMarginPct =
      profitMarginRaw !== null
        ? profitMarginRaw * 100
        : latestRaw?.netIncome && latestRaw.revenue
        ? (latestRaw.netIncome / latestRaw.revenue) * 100
        : null;

    const latestAnnualNetMarginPct =
      latestRaw?.netIncome && latestRaw.revenue
        ? (latestRaw.netIncome / latestRaw.revenue) * 100
        : netMarginPct;

    const roeRaw = num(finMod.returnOnEquity);
    const roePct =
      roeRaw !== null
        ? roeRaw * 100
        : latestRaw?.netIncome && latestRaw.stockholdersEquity && latestRaw.stockholdersEquity > 0
        ? (latestRaw.netIncome / latestRaw.stockholdersEquity) * 100
        : null;

    // FCF, Cash, Debt, Assets (all converted to USD)
    // IMPORTANT: Always prefer audited annual FCF (OCF - CapEx) from fundamentalsTimeSeries over
    // Yahoo's financialData.freeCashflow (which is Levered FCF and severely distorted on MSFT/GOOGL/META/COST).
    const validAnnualFcfs = sortedRaw
      .map((e) => toUsd(e.freeCashFlow))
      .filter((v): v is number => v !== null && Number.isFinite(v));

    const latestAnnualFcf =
      validAnnualFcfs.length > 0 ? validAnnualFcfs[validAnnualFcfs.length - 1] : null;
    const recent3Fcfs = validAnnualFcfs.slice(-3);
    const freeCashFlow3YAvg =
      recent3Fcfs.length > 0
        ? recent3Fcfs.reduce((sum, v) => sum + v, 0) / recent3Fcfs.length
        : null;

    const finFcf = toUsd(num(finMod.freeCashflow));
    const freeCashFlow = latestAnnualFcf ?? finFcf;
    const capexLatest = latestRaw ? toUsd(latestRaw.capex) : null;

    const operatingCashFlow =
      toUsd(num(finMod.operatingCashflow)) ??
      (latestRaw ? toUsd(latestRaw.operatingCashFlow) : null);

    const ttmRevenue = toUsd(num(finMod.totalRevenue));
    const netIncomeTtm =
      toUsd(num(statsMod.netIncomeToCommon)) ??
      (ttmRevenue !== null && profitMarginRaw !== null ? ttmRevenue * profitMarginRaw : null) ??
      (latestRaw ? toUsd(latestRaw.netIncome) : null);

    const totalCash =
      toUsd(num(finMod.totalCash)) ?? (latestRaw ? toUsd(latestRaw.cashAndEquiv) : null);
    const totalDebt =
      toUsd(num(finMod.totalDebt)) ?? (latestRaw ? toUsd(latestRaw.totalDebt) : null);

    const allSortedDesc = Array.from(annualMap.values()).sort(
      (a, b) => Number(b.year) - Number(a.year)
    );
    const latestAssetsRaw = allSortedDesc.find((e) => e.totalAssets !== null)?.totalAssets ?? null;
    const totalAssets = toUsd(latestAssetsRaw);

    const debtToAssetPct =
      totalDebt !== null && totalAssets !== null && totalAssets > 0
        ? (totalDebt / totalAssets) * 100
        : null;

    const newsItems: any[] =
      newsRes.status === 'fulfilled' && Array.isArray((newsRes.value as any)?.news)
        ? (newsRes.value as any).news
        : [];

    const news = newsItems.slice(0, 6).map((n) => ({
      title: String(n.title || ''),
      publisher: String(n.publisher || ''),
      link: String(n.link || ''),
      publishedAt: n.providerPublishTime
        ? new Date(n.providerPublishTime).toISOString()
        : new Date().toISOString(),
    }));

    const prevClose = num(priceMod.regularMarketPreviousClose);
    const dayChangePct =
      num(priceMod.regularMarketChangePercent) !== null
        ? (num(priceMod.regularMarketChangePercent) as number) * 100
        : prevClose && prevClose > 0
        ? ((currentPrice - prevClose) / prevClose) * 100
        : null;

    const divYield = num(detailMod.dividendYield);

    return jsonResponse({
      meta: {
        symbol: String(priceMod.symbol || rawTicker).toUpperCase(),
        companyName: priceMod.longName || priceMod.shortName || rawTicker,
        exchange: priceMod.exchangeName || priceMod.exchange || 'US',
        sector: profileMod.sector || '',
        industry: profileMod.industry || '',
        country: profileMod.country || 'United States',
        website: profileMod.website || '',
        currency: quoteCurrency,
        financialCurrency,
        fxRateToUsd,
        asOfDate: new Date().toISOString(),
        businessSummary: profileMod.longBusinessSummary || '',
      },
      price: {
        current: Number(currentPrice.toFixed(2)),
        previousClose: prevClose !== null ? Number(prevClose.toFixed(2)) : null,
        dayChangePct: dayChangePct !== null ? Number(dayChangePct.toFixed(2)) : null,
        fiftyTwoWeekHigh: Number(fiftyTwoWeekHigh.toFixed(2)),
        fiftyTwoWeekLow: Number(fiftyTwoWeekLow.toFixed(2)),
        dropFromHighPct: Number(dropFromHighPct.toFixed(1)),
        marketCap,
        effectiveShares,
      },
      priceHistory,
      financials: {
        annual,
        revenueCagrPct: revenueCagrPct !== null ? Number(revenueCagrPct.toFixed(1)) : null,
        netIncomeCagrPct: netIncomeCagrPct !== null ? Number(netIncomeCagrPct.toFixed(1)) : null,
        grossMarginPct: grossMarginPct !== null ? Number(grossMarginPct.toFixed(1)) : null,
        netMarginPct: netMarginPct !== null ? Number(netMarginPct.toFixed(1)) : null,
        latestAnnualNetMarginPct:
          latestAnnualNetMarginPct !== null ? Number(latestAnnualNetMarginPct.toFixed(1)) : null,
        roePct: roePct !== null ? Number(roePct.toFixed(1)) : null,
        freeCashFlow,
        freeCashFlow3YAvg,
        capexLatest,
        netIncomeTtm,
        operatingCashFlow,
        totalCash,
        totalDebt,
        totalAssets,
        debtToAssetPct: debtToAssetPct !== null ? Number(debtToAssetPct.toFixed(1)) : null,
        peRatio: num(detailMod.trailingPE),
        forwardPe: num(detailMod.forwardPE),
        dividendYieldPct: divYield !== null ? Number((divYield * 100).toFixed(2)) : null,
      },
      news,
      aiAvailableOnServer: Boolean(process.env.GEMINI_API_KEY),
    });
  } catch (err: any) {
    return jsonResponse(
      {
        error: 'เกิดข้อผิดพลาดระหว่างดึงข้อมูลหุ้นจาก Yahoo Finance',
        detail: err?.message || String(err),
      },
      500
    );
  }
}
