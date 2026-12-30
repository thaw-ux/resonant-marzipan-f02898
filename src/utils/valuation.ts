import {
  ChecklistItem,
  DcfBasis,
  StockAnalysisData,
  ValuationParams,
  ValuationResult,
  VerdictType,
} from '../types/stock';
import { clamp, formatPercent, formatUsdCompact } from './format';

export function estimateDefaultGrowthRate(stock: StockAnalysisData): number {
  const revCagr = stock.financials.revenueCagrPct;
  const niCagr = stock.financials.netIncomeCagrPct;

  let raw: number;
  if (revCagr !== null && niCagr !== null && Number.isFinite(revCagr) && Number.isFinite(niCagr)) {
    // Blend revenue and net income CAGR conservatively (60% revenue, 40% net income)
    raw = revCagr * 0.6 + niCagr * 0.4;
  } else if (revCagr !== null && Number.isFinite(revCagr)) {
    raw = revCagr;
  } else if (niCagr !== null && Number.isFinite(niCagr)) {
    raw = niCagr;
  } else {
    raw = 8;
  }

  // Conservatively cap at 20%/yr (matching video & user spec), floor at 3%/yr
  return Math.round(clamp(raw, 3, 20) * 10) / 10;
}

export function createDefaultValuationParams(
  stock: StockAnalysisData,
  marginOfSafetyPct = 25
): ValuationParams {
  return {
    marginOfSafetyPct,
    growthRatePct: estimateDefaultGrowthRate(stock),
    discountRatePct: 10,
    terminalMultiple: 20,
    forecastYears: 5,
    dcfBasisMode: 'fcf',
  };
}

export function calculateValuation(
  stock: StockAnalysisData,
  params: ValuationParams
): ValuationResult {
  const { financials, price } = stock;
  const fcf = financials.freeCashFlow;
  const fcf3Y = financials.freeCashFlow3YAvg;
  const netIncome = financials.netIncomeTtm;
  const totalCash = financials.totalCash ?? 0;
  const totalDebt = financials.totalDebt ?? 0;
  const effectiveShares = price.effectiveShares;

  let basis: DcfBasis = 'FCF';
  let baseCashFlow: number | null = null;
  let warning: string | null = null;
  let capexNote: string | null = null;

  if (params.dcfBasisMode === 'net_income') {
    if (netIncome !== null && netIncome > 0) {
      basis = 'NET_INCOME';
      baseCashFlow = netIncome;
    } else {
      basis = 'UNAVAILABLE';
      warning = 'กำไรสุทธิ (Net Income) ติดลบหรือไม่พบข้อมูล ไม่สามารถคำนวณ DCF จากฐานกำไรสุทธิได้';
    }
  } else if (params.dcfBasisMode === 'fcf_avg') {
    if (fcf3Y !== null && fcf3Y > 0) {
      basis = 'FCF_3Y_AVG';
      baseCashFlow = fcf3Y;
    } else if (netIncome !== null && netIncome > 0) {
      basis = 'NET_INCOME';
      baseCashFlow = netIncome;
      warning =
        'FCF เฉลี่ย 3 ปีติดลบหรือไม่มีข้อมูล ระบบสลับใช้กำไรสุทธิ (Net Income) เป็นฐานคำนวณ DCF แทน';
    } else {
      basis = 'UNAVAILABLE';
      warning =
        'ทั้งกระแสเงินสดอิสระ (FCF) และกำไรสุทธิ (Net Income) ติดลบ ไม่สามารถคำนวณมูลค่า DCF เชิงบวกได้อย่างน่าเชื่อถือ';
    }
  } else {
    // Default 'fcf' mode: Audited Annual FCF -> fallback Net Income
    if (fcf !== null && fcf > 0) {
      basis = 'FCF';
      baseCashFlow = fcf;
      if (netIncome !== null && netIncome > 0 && fcf < netIncome * 0.55) {
        capexNote = `หมายเหตุ: FCF ปีล่าสุด (${formatUsdCompact(fcf)}) ต่ำกว่ากำไรสุทธิ (${formatUsdCompact(
          netIncome
        )}) ค่อนข้างมาก ซึ่งมักเกิดจากการลงทุนขยายกิจการ/AI CapEx สูงในปีนั้น คุณสามารถกดสลับเทียบกับ "FCF เฉลี่ย 3 ปี" หรือ "Net Income" ได้ด้านบน`;
      }
    } else if (netIncome !== null && netIncome > 0) {
      basis = 'NET_INCOME';
      baseCashFlow = netIncome;
      warning =
        'กระแสเงินสดอิสระ (FCF) ติดลบหรือไม่มีข้อมูล ระบบสลับใช้กำไรสุทธิ (Net Income) เป็นฐานคำนวณ DCF แทน — ควรตรวจงบลงทุน (CapEx) และกระแสเงินสดเพิ่มเติม';
    } else {
      basis = 'UNAVAILABLE';
      baseCashFlow = null;
      warning =
        'ทั้งกระแสเงินสดอิสระ (FCF) และกำไรสุทธิ (Net Income) ติดลบ ไม่สามารถคำนวณมูลค่า DCF เชิงบวกได้อย่างน่าเชื่อถือ';
    }
  }

  const g = params.growthRatePct / 100;
  const r = Math.max(params.discountRatePct, 1) / 100;
  const years = Math.max(1, Math.min(10, Math.round(params.forecastYears)));
  const terminalMultiple = Math.max(1, params.terminalMultiple);

  const projectedCashFlows: Array<{ year: number; cf: number; pv: number }> = [];
  let pvCashFlows = 0;
  let terminalValue = 0;
  let pvTerminalValue = 0;
  let enterpriseValue = 0;
  const netCash = totalCash - totalDebt;
  let equityValue = 0;
  let intrinsicValuePerShare: number | null = null;

  if (baseCashFlow !== null && baseCashFlow > 0 && effectiveShares > 0) {
    for (let t = 1; t <= years; t++) {
      const cf = baseCashFlow * Math.pow(1 + g, t);
      const pv = cf / Math.pow(1 + r, t);
      projectedCashFlows.push({ year: t, cf, pv });
      pvCashFlows += pv;
    }
    const finalCf = baseCashFlow * Math.pow(1 + g, years);
    terminalValue = finalCf * terminalMultiple;
    pvTerminalValue = terminalValue / Math.pow(1 + r, years);
    enterpriseValue = pvCashFlows + pvTerminalValue;
    equityValue = enterpriseValue + netCash;

    if (equityValue > 0) {
      intrinsicValuePerShare = equityValue / effectiveShares;
    } else {
      intrinsicValuePerShare = null;
      warning =
        'หนี้สินสุทธิสูงกว่ามูลค่าปัจจุบันของกระแสเงินสดที่คาดการณ์ ทำให้มูลค่าส่วนของผู้ถือหุ้นติดลบ — ควรระมัดระวังความเสี่ยงด้านหนี้สินสูง';
    }
  }

  const mosPct = clamp(params.marginOfSafetyPct, 0, 80);
  const deepMosPct = clamp(mosPct + 5, 5, 85);

  const currentMarginOfSafetyPct =
    intrinsicValuePerShare !== null && intrinsicValuePerShare > 0
      ? ((intrinsicValuePerShare - price.current) / intrinsicValuePerShare) * 100
      : null;

  const upsidePct =
    intrinsicValuePerShare !== null && intrinsicValuePerShare > 0 && price.current > 0
      ? ((intrinsicValuePerShare - price.current) / price.current) * 100
      : null;

  const safePriceTarget =
    intrinsicValuePerShare !== null ? intrinsicValuePerShare * (1 - mosPct / 100) : null;
  const deepSupportPrice =
    intrinsicValuePerShare !== null ? intrinsicValuePerShare * (1 - deepMosPct / 100) : null;
  const midSupportPrice =
    safePriceTarget !== null && deepSupportPrice !== null
      ? (safePriceTarget + deepSupportPrice) / 2
      : null;

  // --- Buffett 4-Point Checklist ---
  const revCagr = financials.revenueCagrPct;
  const growthPassed = revCagr !== null && revCagr >= 5;

  const gm = financials.grossMarginPct;
  const roe = financials.roePct;
  const moatPassed =
    gm !== null && roe !== null
      ? gm >= 40 && roe >= 15
      : roe !== null
      ? roe >= 15
      : gm !== null
      ? gm >= 40
      : false;

  const cashPassed = fcf !== null && fcf > 0;

  const debtToAsset = financials.debtToAssetPct;
  const debtSafe = debtToAsset !== null ? debtToAsset < 50 : true;
  const mosSafe = currentMarginOfSafetyPct !== null && currentMarginOfSafetyPct >= mosPct;
  const riskPassed = debtSafe && mosSafe;

  const checklist: ChecklistItem[] = [
    {
      key: 'GROWTH',
      label: 'GROWTH',
      shortValue: revCagr !== null ? `รายได้ ${formatPercent(revCagr, 1, true)}/ปี` : 'ไม่มีข้อมูล CAGR',
      passed: growthPassed,
      detail:
        revCagr !== null
          ? growthPassed
            ? `รายได้เติบโตเฉลี่ย ${formatPercent(revCagr, 1, true)}/ปี (ผ่านเกณฑ์ ≥ 5%/ปี)`
            : `รายได้เติบโตเฉลี่ย ${formatPercent(revCagr, 1, true)}/ปี (ต่ำกว่าเกณฑ์ 5%/ปี)`
          : 'ข้อมูลงบย้อนหลังไม่เพียงพอคำนวณ CAGR',
    },
    {
      key: 'MOAT',
      label: 'MOAT',
      shortValue: moatPassed ? 'คูเมืองแกร่ง' : 'คูเมืองยังไม่ชัด',
      passed: moatPassed,
      detail: `Gross Margin ${formatPercent(gm)} (เกณฑ์ ≥40%) • ROE ${formatPercent(roe)} (เกณฑ์ ≥15%)`,
    },
    {
      key: 'CASH',
      label: 'CASH',
      shortValue: `FCF ${formatUsdCompact(fcf)}`,
      passed: cashPassed,
      detail: cashPassed
        ? `สร้างเงินสดอิสระเป็นบวก ${formatUsdCompact(fcf)}/ปี`
        : 'เงินสดอิสระติดลบหรือไม่มีข้อมูล',
    },
    {
      key: 'RISK',
      label: 'RISK',
      shortValue:
        debtToAsset !== null
          ? `หนี้ ${formatPercent(debtToAsset)}`
          : `MoS ${formatPercent(currentMarginOfSafetyPct)}`,
      passed: riskPassed,
      detail: [
        debtToAsset !== null
          ? debtSafe
            ? `หนี้/สินทรัพย์ ${formatPercent(debtToAsset)} (<50%)`
            : `หนี้/สินทรัพย์สูง ${formatPercent(debtToAsset)} (≥50%)`
          : null,
        currentMarginOfSafetyPct !== null
          ? mosSafe
            ? `MoS ${formatPercent(currentMarginOfSafetyPct)} (ผ่านเป้า ${mosPct}%)`
            : `MoS ${formatPercent(currentMarginOfSafetyPct)} (ต่ำกว่าเป้า ${mosPct}%)`
          : 'คำนวณ MoS ไม่ได้',
      ]
        .filter(Boolean)
        .join(' • '),
    },
  ];

  const passedCount = checklist.filter((c) => c.passed).length;

  let verdictType: VerdictType;
  let verdictLabel: string;
  let verdictSublabel: string;

  if (passedCount === 4) {
    verdictType = 'BUY';
    verdictLabel = 'น่าทยอยสะสม';
    verdictSublabel = `ผ่านครบทั้งพื้นฐานและโซนปลอดภัย (MoS ≥ ${mosPct}%)`;
  } else if (passedCount === 3) {
    verdictType = 'WAIT';
    if (!riskPassed && growthPassed && moatPassed && cashPassed) {
      verdictLabel = 'รอราคา';
      verdictSublabel = !debtSafe
        ? 'ธุรกิจแกร่ง แต่ระดับหนี้สินสูงและราคายังไม่เผื่อส่วนลดพอ'
        : `ธุรกิจแกร่ง รอย่อเข้าโซนปลอดภัย (MoS ${mosPct}%)`;
    } else {
      verdictLabel = 'รอราคา / ตรวจเพิ่ม';
      verdictSublabel = 'ผ่านเกณฑ์ส่วนใหญ่ แต่ยังมี 1 ด้านที่ควรตรวจสอบก่อนลงทุน';
    }
  } else {
    verdictType = 'AVOID';
    verdictLabel = 'ระมัดระวัง / หลีกเลี่ยง';
    verdictSublabel = 'ยังไม่ผ่านเกณฑ์ความปลอดภัยสไตล์บัฟเฟตต์หลายข้อ';
  }

  const riskSummaryBullets: string[] = [];
  if (currentMarginOfSafetyPct === null) {
    riskSummaryBullets.push('ไม่สามารถประเมินมูลค่า DCF เป็นบวกได้');
  } else if (currentMarginOfSafetyPct < 0) {
    riskSummaryBullets.push(
      `ราคาตลาดแพงกว่ามูลค่า DCF ${formatPercent(Math.abs(currentMarginOfSafetyPct))} (ไม่มีส่วนลดปลอดภัย)`
    );
  } else if (currentMarginOfSafetyPct < mosPct) {
    riskSummaryBullets.push(
      `MoS ปัจจุบัน ${formatPercent(currentMarginOfSafetyPct)} ยังแคบกว่าเป้าที่คุณตั้ง (${mosPct}%)`
    );
  } else {
    riskSummaryBullets.push(
      `มีส่วนลดปลอดภัย ${formatPercent(currentMarginOfSafetyPct)} ผ่านเกณฑ์ที่คุณตั้ง (${mosPct}%)`
    );
  }

  if (debtToAsset !== null && debtToAsset >= 50) {
    riskSummaryBullets.push(`หนี้สินต่อสินทรัพย์สูง ${formatPercent(debtToAsset)} (เกินเกณฑ์ 50%)`);
  }
  if (financials.totalCash !== null && financials.totalDebt !== null && financials.totalDebt > financials.totalCash) {
    riskSummaryBullets.push(
      `หนี้รวม ${formatUsdCompact(financials.totalDebt)} มากกว่าเงินสดในมือ ${formatUsdCompact(financials.totalCash)}`
    );
  }
  if (!cashPassed) {
    riskSummaryBullets.push('กระแสเงินสดอิสระ (FCF) ยังไม่เป็นบวก');
  }

  return {
    basis,
    baseCashFlow,
    warning,
    capexNote,
    projectedCashFlows,
    pvCashFlows,
    terminalValue,
    pvTerminalValue,
    enterpriseValue,
    netCash,
    equityValue,
    intrinsicValuePerShare,
    currentMarginOfSafetyPct,
    upsidePct,
    safePriceTarget,
    midSupportPrice,
    deepSupportPrice,
    deepMosPct,
    checklist,
    passedCount,
    verdictType,
    verdictLabel,
    verdictSublabel,
    riskSummaryBullets,
  };
}
