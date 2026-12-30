import { QualitativeAnalysis, StockAnalysisData, ValuationResult } from '../types/stock';
import { formatPercent, formatPrice, formatUsdCompact } from './format';

const SECTOR_THAI_MAP: Record<string, string> = {
  Technology: 'เทคโนโลยีและซอฟต์แวร์',
  Healthcare: 'สุขภาพและการแพทย์',
  'Financial Services': 'บริการทางการเงินและธนาคาร',
  'Consumer Cyclical': 'สินค้าฟุ่มเฟือยและค้าปลีก',
  'Consumer Defensive': 'สินค้าอุปโภคบริโภคจำเป็น',
  'Communication Services': 'สื่อสารและแพลตฟอร์มดิจิทัล',
  Industrials: 'อุตสาหกรรมและโครงสร้างพื้นฐาน',
  Energy: 'พลังงานและสาธารณูปโภค',
  Utilities: 'สาธารณูปโภคขั้นพื้นฐาน',
  'Real Estate': 'อสังหาริมทรัพย์',
  'Basic Materials': 'วัตถุดิบและเคมีภัณฑ์',
};

export function translateSector(sector: string): string {
  return SECTOR_THAI_MAP[sector] || sector || 'ธุรกิจชั้นนำในตลาดสหรัฐฯ';
}

function summarizeEnglishProfile(summary: string, maxLen = 220): string {
  if (!summary) return 'บริษัทจดทะเบียนในตลาดหุ้นสหรัฐอเมริกาที่มีการดำเนินธุรกิจและฐานลูกค้าในระดับสากล';
  const sentences = summary.split(/(?<=[.!?])\s+/).filter(Boolean);
  const picked = sentences.slice(0, 2).join(' ');
  if (picked.length <= maxLen) return picked;
  return `${picked.slice(0, maxLen).trim()}...`;
}

export function buildRuleBasedQualitative(
  stock: StockAnalysisData,
  valuation: ValuationResult
): QualitativeAnalysis {
  const { meta, price, financials, news } = stock;
  const sectorTh = translateSector(meta.sector);
  const dropAbs = Math.abs(price.dropFromHighPct);
  const isDropped = price.dropFromHighPct <= -10;
  const revCagr = financials.revenueCagrPct;
  const gm = financials.grossMarginPct;
  const roe = financials.roePct;
  const nm = financials.netMarginPct;
  const fcf = financials.freeCashFlow;
  const debtToAsset = financials.debtToAssetPct;

  const headlineHook = isDropped
    ? revCagr !== null && revCagr > 0
      ? 'ร่วงแรงสวนกำไร... ถูกจริงหรือกับดัก?'
      : `ปรับฐานแรง -${dropAbs.toFixed(1)}%... โอกาสหรือความเสี่ยง?`
    : valuation.currentMarginOfSafetyPct !== null && valuation.currentMarginOfSafetyPct > 15
    ? 'ราคาต่ำกว่ามูลค่าจริง... โอกาสสะสมหรือไม่?'
    : 'หุ้นแกร่งในตลาดสหรัฐฯ... ราคานี้คุ้มค่าแค่ไหน?';

  const topHeadline = news[0]?.title;
  const secondHeadline = news[1]?.title;

  const marketSentimentPoints: string[] = [
    isDropped
      ? `ราคาหุ้นผันผวนปรับลง ${dropAbs.toFixed(1)}% จากจุดสูงสุดรอบ 52 สัปดาห์ (${formatPrice(price.fiftyTwoWeekHigh)}) ตามอารมณ์ตลาดและกระแสข่าวระยะสั้น`
      : `ราคาหุ้นเคลื่อนไหวตามกระแสข่าวรายวันและอารมณ์ตลาดระยะสั้น (ปัจจุบัน ${formatPrice(price.current)} เทียบ 52W High ${formatPrice(price.fiftyTwoWeekHigh)})`,
    topHeadline
      ? `พาดหัวข่าวล่าสุด: "${topHeadline}"`
      : `ความกังวลเรื่องอัตราดอกเบี้ย เศรษฐกิจมหภาค และการแข่งขันในกลุ่ม${sectorTh}`,
  ];

  const fundamentalsPoints: string[] = [
    fcf !== null && fcf > 0
      ? `ฐานธุรกิจและลูกค้ายังสร้างกระแสเงินสดอิสระได้จริง ${formatUsdCompact(fcf)}/ปี (รายได้โตเฉลี่ย ${formatPercent(revCagr, 1, true)}/ปี)`
      : `อยู่ในอุตสาหกรรม${sectorTh} (${meta.industry || meta.sector}) มูลค่าตลาด ${formatUsdCompact(price.marketCap)}`,
    secondHeadline
      ? `ประเด็นธุรกิจที่น่าติดตาม: "${secondHeadline}"`
      : `ความสามารถทำกำไรจริง: อัตรากำไรขั้นต้น ${formatPercent(gm)} และกำไรสุทธิ ${formatPercent(nm)}`,
  ];

  const strengths: string[] = [];
  if (gm !== null && gm >= 40) {
    strengths.push(
      `อำนาจตั้งราคาสูง สะท้อนจากอัตรากำไรขั้นต้น (Gross Margin) สูงถึง ${formatPercent(gm)} แสดงถึงแบรนด์หรือเทคโนโลยีที่เลียนแบบยาก`
    );
  } else if (gm !== null) {
    strengths.push(
      `ธุรกิจขนาดใหญ่ในกลุ่ม${sectorTh} มูลค่าตลาด ${formatUsdCompact(price.marketCap)} (Gross Margin ${formatPercent(gm)})`
    );
  }
  if (roe !== null && roe >= 15) {
    strengths.push(
      `บริหารเงินทุนได้ยอดเยี่ยมด้วย ROE ${formatPercent(roe)} (สูงกว่าเกณฑ์ 15%+ ของบัฟเฟตต์) และกำไรสุทธิ ${formatPercent(nm)}`
    );
  } else if (roe !== null) {
    strengths.push(`ผลตอบแทนต่อส่วนของผู้ถือหุ้น (ROE) อยู่ที่ ${formatPercent(roe)} และ Net Margin ${formatPercent(nm)}`);
  }
  if (fcf !== null && fcf > 0) {
    strengths.push(
      `ผลิตเงินสดอิสระได้จริง ${formatUsdCompact(fcf)} ต่อปี ช่วยรองรับการลงทุนขยายกิจการ จ่ายปันผล หรือซื้อหุ้นคืน`
    );
  }
  if (strengths.length === 0) {
    strengths.push(`บริษัทชั้นนำในกลุ่ม ${meta.industry || meta.sector} จดทะเบียนในตลาด ${meta.exchange}`);
  }

  const watchpoints: string[] = [];
  if (debtToAsset !== null && debtToAsset >= 45) {
    watchpoints.push(
      `สัดส่วนหนี้ต่อสินทรัพย์ค่อนข้างสูง (${formatPercent(debtToAsset)}) ต้องระวังภาระดอกเบี้ยในช่วงเศรษฐกิจชะลอตัว`
    );
  } else if (
    financials.totalDebt !== null &&
    financials.totalCash !== null &&
    financials.totalDebt > financials.totalCash
  ) {
    watchpoints.push(
      `หนี้สินรวม (${formatUsdCompact(financials.totalDebt)}) ยังสูงกว่าเงินสดในมือ (${formatUsdCompact(financials.totalCash)}) ควรติดตามกระแสเงินสดจ่ายคืนหนี้`
    );
  }
  if (revCagr !== null && revCagr < 5) {
    watchpoints.push(
      `การเติบโตของรายได้เฉลี่ยชะลอตัว (${formatPercent(revCagr, 1, true)}/ปี) ต้องระวังการแข่งขันแย่งส่วนแบ่งตลาด`
    );
  } else {
    watchpoints.push(`ต้องเฝ้าระวังคู่แข่งรายใหม่ แรงกดดันด้านราคา และการเปลี่ยนแปลงเทคโนโลยีในกลุ่ม${sectorTh}`);
  }
  watchpoints.push('ห้ามจ่ายซื้อแพงเกินมูลค่าจริง แม้ธุรกิจจะแข็งแกร่งแค่ไหนก็ตาม — ต้องรอส่วนลดปลอดภัย (MoS)');

  const moatVerdict =
    gm !== null && gm >= 40 && roe !== null && roe >= 15
      ? 'คูเมืองแข็งแกร่ง ผ่านเกณฑ์ปราสาทของบัฟเฟตต์ (Gross Margin ≥ 40% และ ROE ≥ 15%)'
      : roe !== null && roe >= 15
      ? 'ประสิทธิภาพทำกำไรบนทุนดี (ROE ≥ 15%) แต่ควรตรวจความยั่งยืนของอัตรากำไรขั้นต้น'
      : 'คูเมืองยังไม่โดดเด่นชัดตามเกณฑ์ตัวเลขบัฟเฟตต์ ควรวิเคราะห์ความได้เปรียบเชิงคุณภาพเพิ่มเติม';

  const riskParts: string[] = [];
  if (financials.totalDebt !== null && financials.totalCash !== null && financials.totalDebt > financials.totalCash) {
    riskParts.push('หนี้มากกว่าเงินสด');
  }
  if (debtToAsset !== null && debtToAsset >= 50) {
    riskParts.push(`หนี้/สินทรัพย์สูง ${formatPercent(debtToAsset)}`);
  }
  if (valuation.currentMarginOfSafetyPct !== null) {
    riskParts.push(`MoS ${formatPercent(valuation.currentMarginOfSafetyPct)}`);
  }
  if (isDropped) {
    riskParts.push(`ราคาปรับฐาน ${price.dropFromHighPct.toFixed(1)}%`);
  }

  return {
    source: 'rule',
    headlineHook,
    sentimentVsFundamentals: {
      marketSentimentTitle: 'อารมณ์ตลาดชั่วคราว',
      marketSentimentPoints,
      marketSentimentFooter: 'เขย่าราคาระยะสั้น ไม่เปลี่ยนมูลค่าระยะยาว',
      fundamentalsTitle: 'พื้นฐานธุรกิจจริง',
      fundamentalsPoints,
      fundamentalsFooter: 'สร้างกระแสเงินสดให้ผู้ถือหุ้น 5–10 ปี',
    },
    businessModel: {
      subtitle: `${meta.companyName} (${meta.symbol}) ทำธุรกิจอะไร & หาเงินยังไง?`,
      steps: [
        {
          title: `ธุรกิจหลักในกลุ่ม${sectorTh} (${meta.industry || meta.sector})`,
          description: summarizeEnglishProfile(meta.businessSummary),
          highlight: `จุดเด่น: จดทะเบียนในตลาด ${meta.exchange} • มูลค่าตลาด ${formatUsdCompact(price.marketCap)}`,
        },
        {
          title: 'ความสามารถทำกำไรและสเกลธุรกิจ',
          badge: 'สเกล & มาร์จิน',
          description: `เปลี่ยนยอดขายเป็นกำไรขั้นต้นได้ ${formatPercent(gm)} และเหลือเป็นกำไรสุทธิ ${formatPercent(nm)} พร้อมผลตอบแทนต่อทุน (ROE) ${formatPercent(roe)}`,
          highlight:
            revCagr !== null
              ? `ผลลัพธ์: รายได้เติบโตเฉลี่ย ${formatPercent(revCagr, 1, true)}/ปี ในช่วงงบย้อนหลัง`
              : 'ผลลัพธ์: ฐานธุรกิจระดับสากลที่สร้างรายได้ต่อเนื่อง',
        },
        {
          title: 'ความเสี่ยงที่ตลาดจับตาและมูลค่าหุ้น',
          description: isDropped
            ? `ราคาหุ้นปรับตัวลดลง ${dropAbs.toFixed(1)}% จากจุดสูงสุด 52 สัปดาห์ ตลาดอาจกังวลเรื่องการแข่งขันหรือแนวโน้มการเติบโตระยะสั้น จึงต้องเทียบราคาตลาดกับมูลค่าจริง`
            : `ราคาหุ้นปัจจุบัน ${formatPrice(price.current)} ใกล้เคียงกรอบราคาตลาด จึงต้องประเมินมูลค่าจริงด้วย DCF เพื่อไม่ให้ซื้อแพงเกินไป`,
          highlight: `ราคาตลาด ${formatPrice(price.current)} เทียบมูลค่า DCF ${formatPrice(valuation.intrinsicValuePerShare)}`,
        },
      ],
      fcfNote:
        fcf !== null && fcf > 0
          ? `เงินสดไหลเข้าต่อเนื่อง หลังหักลงทุนแล้ว FCF ${formatUsdCompact(fcf)}/ปี`
          : `กระแสเงินสดอิสระปัจจุบัน ${formatUsdCompact(fcf)} (ควรตรวจรอบการลงทุน CapEx)`,
      bottomSummary: `กลุ่มธุรกิจ: ${sectorTh} (${meta.industry || '-'}) • คูเมือง: Gross Margin ${formatPercent(gm)} • ROE ${formatPercent(roe)}`,
    },
    moat: {
      strengths,
      watchpoints,
      verdictText: moatVerdict,
    },
    riskTagline: riskParts.length > 0 ? riskParts.join(' • ') : `ติดตามการแข่งขันในกลุ่ม${sectorTh}`,
  };
}
