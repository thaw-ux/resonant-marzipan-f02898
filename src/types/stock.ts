export interface AnnualFinancial {
  year: string;
  revenue: number;
  netIncome: number;
  grossProfit: number | null;
  operatingCashFlow: number | null;
  capex: number | null;
  freeCashFlow: number | null;
}

export interface PricePoint {
  date: string;
  close: number;
}

export interface StockNewsItem {
  title: string;
  publisher: string;
  link: string;
  publishedAt: string;
}

export interface StockMeta {
  symbol: string;
  companyName: string;
  exchange: string;
  sector: string;
  industry: string;
  country: string;
  website: string;
  currency: string;
  financialCurrency: string;
  fxRateToUsd: number;
  asOfDate: string;
  businessSummary: string;
}

export interface StockPriceSummary {
  current: number;
  previousClose: number | null;
  dayChangePct: number | null;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  dropFromHighPct: number;
  marketCap: number;
  effectiveShares: number;
}

export interface StockFinancials {
  annual: AnnualFinancial[];
  revenueCagrPct: number | null;
  netIncomeCagrPct: number | null;
  grossMarginPct: number | null;
  netMarginPct: number | null;
  latestAnnualNetMarginPct: number | null;
  roePct: number | null;
  freeCashFlow: number | null;
  freeCashFlow3YAvg: number | null;
  capexLatest: number | null;
  netIncomeTtm: number | null;
  operatingCashFlow: number | null;
  totalCash: number | null;
  totalDebt: number | null;
  totalAssets: number | null;
  debtToAssetPct: number | null;
  peRatio: number | null;
  forwardPe: number | null;
  dividendYieldPct: number | null;
}

export interface StockAnalysisData {
  meta: StockMeta;
  price: StockPriceSummary;
  priceHistory: PricePoint[];
  financials: StockFinancials;
  news: StockNewsItem[];
  aiAvailableOnServer: boolean;
}

export interface SearchResultItem {
  symbol: string;
  shortName: string;
  longName: string;
  exchange: string;
  quoteType: string;
}

export type DcfBasisMode = 'fcf' | 'fcf_avg' | 'net_income';

export interface ValuationParams {
  marginOfSafetyPct: number;
  growthRatePct: number;
  discountRatePct: number;
  terminalMultiple: number;
  forecastYears: number;
  dcfBasisMode: DcfBasisMode;
}

export type DcfBasis = 'FCF' | 'FCF_3Y_AVG' | 'NET_INCOME' | 'UNAVAILABLE';

export interface ChecklistItem {
  key: 'GROWTH' | 'MOAT' | 'CASH' | 'RISK';
  label: string;
  shortValue: string;
  passed: boolean;
  detail: string;
}

export type VerdictType = 'BUY' | 'WAIT' | 'AVOID';

export interface ValuationResult {
  basis: DcfBasis;
  baseCashFlow: number | null;
  warning: string | null;
  capexNote: string | null;
  projectedCashFlows: Array<{ year: number; cf: number; pv: number }>;
  pvCashFlows: number;
  terminalValue: number;
  pvTerminalValue: number;
  enterpriseValue: number;
  netCash: number;
  equityValue: number;
  intrinsicValuePerShare: number | null;
  currentMarginOfSafetyPct: number | null;
  upsidePct: number | null;
  safePriceTarget: number | null;
  midSupportPrice: number | null;
  deepSupportPrice: number | null;
  deepMosPct: number;
  checklist: ChecklistItem[];
  passedCount: number;
  verdictType: VerdictType;
  verdictLabel: string;
  verdictSublabel: string;
  riskSummaryBullets: string[];
}

export interface QualitativeAnalysis {
  source: 'rule' | 'gemini';
  headlineHook: string;
  sentimentVsFundamentals: {
    marketSentimentTitle: string;
    marketSentimentPoints: string[];
    marketSentimentFooter: string;
    fundamentalsTitle: string;
    fundamentalsPoints: string[];
    fundamentalsFooter: string;
  };
  businessModel: {
    subtitle: string;
    steps: [
      { title: string; badge?: string; description: string; highlight: string },
      { title: string; badge: string; description: string; highlight: string },
      { title: string; description: string; highlight: string }
    ];
    fcfNote: string;
    bottomSummary: string;
  };
  moat: {
    strengths: string[];
    watchpoints: string[];
    verdictText: string;
  };
  riskTagline: string;
}
