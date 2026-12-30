import React from 'react';
import { AlertTriangle, SlidersHorizontal } from 'lucide-react';
import {
  DcfBasisMode,
  QualitativeAnalysis,
  StockAnalysisData,
  ValuationParams,
  ValuationResult,
} from '../../types/stock';
import { clamp, formatPercent, formatPrice, formatUsdCompact } from '../../utils/format';
import { BalanceScaleSvg, PriceMapSvg, RevenueNetIncomeChart } from '../charts/Visuals';

interface Slide5to8Props {
  stock: StockAnalysisData;
  valuation: ValuationResult;
  params: ValuationParams;
  qualitative: QualitativeAnalysis;
  onOpenDcfPanel: () => void;
  onChangeDcfBasis?: (mode: DcfBasisMode) => void;
}

export const Slide05Financials: React.FC<Slide5to8Props> = ({ stock }) => {
  const { financials } = stock;
  const years = financials.annual;
  const yearRange =
    years.length >= 2
      ? `${years[0].year}–${years[years.length - 1].year}`
      : years[0]?.year || 'ย้อนหลัง';
  const latestYear = years[years.length - 1];

  const gm = financials.grossMarginPct ?? 0;
  const nm = financials.netMarginPct ?? 0;

  return (
    <section id="slide-5" className="slide-card">
      <div className="slide-header-meta">
        <span>
          <strong className="slide-num-tag">05 / 08</strong> • งบการเงิน {yearRange}
        </span>
        <span>หน่วย: USD</span>
      </div>

      <h2 className="slide-title">
        {financials.revenueCagrPct !== null && financials.revenueCagrPct >= 5
          ? 'รายได้และกำไรเติบโตต่อเนื่อง'
          : 'ภาพรวมรายได้และกำไรย้อนหลัง 4 ปี'}
      </h2>

      <div style={{ border: '1.5px solid #d9cebc', background: '#fffdf9', padding: '14px 12px 8px' }}>
        <RevenueNetIncomeChart
          annual={years}
          revCagr={financials.revenueCagrPct}
          niCagr={financials.netIncomeCagrPct}
        />
      </div>

      <div className="margin-strip">
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#5c5248' }}>อัตรากำไรขั้นต้น</div>
          <div className="margin-big-num">{formatPercent(financials.grossMarginPct)}</div>
        </div>

        <div>
          <div className="stacked-bar-row">
            <div className="stacked-bar-label">
              <span>ยอดขายรวม</span>
              <span className="mono">100%</span>
            </div>
            <div className="hbar-track">
              <div className="hbar-fill" style={{ width: '100%', background: '#d9cebc' }} />
            </div>
          </div>

          <div className="stacked-bar-row">
            <div className="stacked-bar-label">
              <span>กำไรขั้นต้น (Gross Margin)</span>
              <span className="mono">{formatPercent(financials.grossMarginPct)}</span>
            </div>
            <div className="hbar-track">
              <div className="hbar-fill blue" style={{ width: `${clamp(gm, 0, 100)}%` }} />
            </div>
          </div>

          <div className="stacked-bar-row" style={{ marginBottom: 0 }}>
            <div className="stacked-bar-label">
              <span>กำไรสุทธิ (Net Margin)</span>
              <span className="mono">{formatPercent(financials.netMarginPct)}</span>
            </div>
            <div className="hbar-track">
              <div
                className={`hbar-fill ${nm >= 0 ? 'green' : 'red'}`}
                style={{ width: `${clamp(Math.abs(nm), 0, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {latestYear && (
        <div
          className="net-income-banner"
          style={
            latestYear.netIncome < 0
              ? { background: '#f8e7e2', borderColor: '#b8412b', color: '#b8412b' }
              : undefined
          }
        >
          กำไรสุทธิปี {latestYear.year}: <span className="mono">{formatUsdCompact(latestYear.netIncome)}</span>
          {financials.revenueCagrPct !== null && (
            <span style={{ fontSize: 13.5, fontWeight: 500, marginLeft: 10 }}>
              (รายได้โตเฉลี่ย {formatPercent(financials.revenueCagrPct, 1, true)}/ปี)
            </span>
          )}
        </div>
      )}
    </section>
  );
};

export const Slide06Ratios: React.FC<Slide5to8Props> = ({ stock }) => {
  const { financials } = stock;
  const roe = financials.roePct;
  const nm = financials.netMarginPct;
  const gm = financials.grossMarginPct;
  const fcf = financials.freeCashFlow;
  const cash = financials.totalCash;
  const debt = financials.totalDebt;
  const dta = financials.debtToAssetPct;

  const roePass = roe !== null && roe >= 15;
  const nmStrong = nm !== null && nm >= 15;
  const fcfPositive = fcf !== null && fcf > 0;
  const dtaSafe = dta !== null && dta < 50;

  const maxCashFcf = Math.max(Math.abs(cash ?? 0), Math.abs(fcf ?? 0), 1);

  return (
    <section id="slide-6" className="slide-card">
      <div className="slide-header-meta">
        <span>
          <strong className="slide-num-tag">06 / 08</strong> • แปลอัตราส่วนการเงินเป็นภาษาคน
        </span>
        <span>ประสิทธิภาพกำไร • เงินสด & หนี้</span>
      </div>

      <h2 className="slide-title">ธุรกิจนี้เก่งแค่ไหนในโลกจริง?</h2>

      {/* Part 1/2: Profitability */}
      <div className="ratio-section-label">ส่วนที่ 1/2 • ประสิทธิภาพการทำกำไร</div>

      <div className="ratio-card">
        <div className="ratio-top">
          <div>
            <div className="ratio-name">ROE (ผลตอบแทนต่อทุน)</div>
            <div className="ratio-value" style={{ color: roePass ? '#2c6b47' : '#c2781f' }}>
              {formatPercent(roe)}
            </div>
            <span className={`ratio-badge ${roePass ? 'pass' : 'warn'}`}>
              {roe === null ? 'ไม่มีข้อมูล' : roePass ? 'ผ่านเกณฑ์ 15%+ บัฟเฟตต์' : 'ต่ำกว่าเกณฑ์ 15%+'}
            </span>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span>สเกลเทียบเกณฑ์บัฟเฟตต์ (ROE %)</span>
              <span className="mono" style={{ color: '#2c6b47', fontWeight: 700 }}>
                เกณฑ์ +15%
              </span>
            </div>
            <div style={{ position: 'relative' }}>
              <div className="hbar-track" style={{ height: 22 }}>
                <div
                  className={`hbar-fill ${roePass ? 'green' : roe !== null && roe < 0 ? 'red' : 'amber'}`}
                  style={{ width: `${clamp(Math.abs(roe ?? 0), 0, 100)}%` }}
                />
              </div>
              {/* 15% marker line */}
              <div
                style={{
                  position: 'absolute',
                  left: '15%',
                  top: -4,
                  bottom: -4,
                  width: 2,
                  background: '#1f1b18',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#84786b', marginTop: 4 }} className="mono">
              <span>0%</span>
              <span>15%</span>
              <span>50%</span>
              <span>100%+</span>
            </div>
          </div>
        </div>

        <div className="plain-thai-box">
          <div className="plain-thai-label">แปลเป็นภาษาคน:</div>
          {roe !== null ? (
            <>
              ลงทุน <strong>100฿</strong> ปั่นกำไรคืนได้{' '}
              <strong className="mono">{roe.toFixed(1)}฿</strong>{' '}
              {roePass ? '(ผ่านเกณฑ์ 15%+ สไตล์บัฟเฟตต์)' : '(ยังต่ำกว่าเกณฑ์ 15% ของบัฟเฟตต์)'}
            </>
          ) : (
            'ไม่สามารถคำนวณ ROE ได้ (อาจเกิดจากส่วนของผู้ถือหุ้นติดลบจากการซื้อหุ้นคืนหรือขาดทุนสะสม)'
          )}
        </div>
      </div>

      <div className="ratio-card">
        <div className="ratio-top">
          <div>
            <div className="ratio-name">Net Margin (กำไรสุทธิ 12 ด.)</div>
            <div className="ratio-value" style={{ color: nmStrong ? '#2c6b47' : '#c2781f' }}>
              {formatPercent(nm)}
            </div>
            <span className={`ratio-badge ${nmStrong ? 'pass' : nm !== null && nm < 0 ? 'fail' : 'warn'}`}>
              {nm === null ? 'ไม่มีข้อมูล' : nmStrong ? 'มาร์จินแกร่ง' : nm < 0 ? 'ยังขาดทุนสุทธิ' : 'มาร์จินปานกลาง'}
            </span>
          </div>

          <div>
            <div style={{ fontSize: 12, marginBottom: 6, color: '#5c5248' }}>
              เทียบอัตรากำไรขั้นต้น vs กำไรสุทธิ
            </div>
            <div className="stacked-bar-row">
              <div className="stacked-bar-label">
                <span>ขั้นต้น (Gross)</span>
                <span className="mono">{formatPercent(gm)}</span>
              </div>
              <div className="hbar-track">
                <div className="hbar-fill blue" style={{ width: `${clamp(gm ?? 0, 0, 100)}%` }} />
              </div>
            </div>
            <div className="stacked-bar-row" style={{ marginBottom: 0 }}>
              <div className="stacked-bar-label">
                <span>สุทธิ (Net)</span>
                <span className="mono">{formatPercent(nm)}</span>
              </div>
              <div className="hbar-track">
                <div
                  className={`hbar-fill ${(nm ?? 0) >= 0 ? 'green' : 'red'}`}
                  style={{ width: `${clamp(Math.abs(nm ?? 0), 0, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="plain-thai-box">
          <div className="plain-thai-label">แปลเป็นภาษาคน:</div>
          {nm !== null ? (
            <>
              ขายของ <strong>100฿</strong> เหลือกำไรเข้ากระเป๋า{' '}
              <strong className="mono">{nm.toFixed(1)}฿</strong>
              {financials.latestAnnualNetMarginPct !== null && (
                <span> • ปีล่าสุด: {formatPercent(financials.latestAnnualNetMarginPct)}</span>
              )}
            </>
          ) : (
            'ไม่มีข้อมูลอัตรากำไรสุทธิ 12 เดือนล่าสุด'
          )}
        </div>
      </div>

      {/* Part 2/2: Cash & Debt */}
      <div className="ratio-section-label">ส่วนที่ 2/2 • เงินสด & ความแข็งแกร่งของหนี้</div>

      <div className="ratio-card">
        <div className="ratio-top">
          <div>
            <div className="ratio-name">Free Cash Flow (เงินสดอิสระ)</div>
            <div className="ratio-value" style={{ color: fcfPositive ? '#2c6b47' : '#b8412b' }}>
              {formatUsdCompact(fcf)}
            </div>
            <span className={`ratio-badge ${fcfPositive ? 'pass' : 'fail'}`}>
              {fcfPositive ? 'เงินสดแกร่ง' : 'FCF ติดลบ/ไม่มีข้อมูล'}
            </span>
          </div>

          <div>
            <div style={{ fontSize: 12, marginBottom: 6, color: '#5c5248' }}>
              เงินสดในมือ vs กระแสเงินสดอิสระ (USD)
            </div>
            <div className="stacked-bar-row">
              <div className="stacked-bar-label">
                <span>เงินสดคงเหลือ (Cash)</span>
                <span className="mono">{formatUsdCompact(cash)}</span>
              </div>
              <div className="hbar-track">
                <div
                  className="hbar-fill blue"
                  style={{ width: `${clamp(((cash ?? 0) / maxCashFcf) * 100, 3, 100)}%` }}
                />
              </div>
            </div>
            <div className="stacked-bar-row" style={{ marginBottom: 0 }}>
              <div className="stacked-bar-label">
                <span>FCF 12 เดือน</span>
                <span className="mono">{formatUsdCompact(fcf)}</span>
              </div>
              <div className="hbar-track">
                <div
                  className={`hbar-fill ${fcfPositive ? 'green' : 'red'}`}
                  style={{ width: `${clamp((Math.abs(fcf ?? 0) / maxCashFcf) * 100, 3, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="plain-thai-box">
          <div className="plain-thai-label">แปลเป็นภาษาคน:</div>
          {fcfPositive ? (
            <>
              เงินสดอิสระไหลเข้ากระเป๋าจริง <strong className="mono">{formatUsdCompact(fcf)}</strong>{' '}
              ต่อปี หลังหักเงินลงทุนขยายกิจการแล้ว
            </>
          ) : (
            <>
              กระแสเงินสดอิสระอยู่ที่ <strong className="mono">{formatUsdCompact(fcf)}</strong>{' '}
              (บริษัทอาจกำลังลงทุนหนักหรือกระแสเงินสดจากการดำเนินงานยังไม่พอครอบคลุมรายจ่ายลงทุน)
            </>
          )}
        </div>
      </div>

      <div className="ratio-card" style={{ marginBottom: 0 }}>
        <div className="ratio-top">
          <div>
            <div className="ratio-name">Debt / Asset (หนี้ต่อสินทรัพย์)</div>
            <div className="ratio-value" style={{ color: dtaSafe ? '#c2781f' : '#b8412b' }}>
              {formatPercent(dta)}
            </div>
            <span className={`ratio-badge ${dta === null ? 'warn' : dtaSafe ? 'pass' : 'fail'}`}>
              {dta === null
                ? 'ไม่มีข้อมูลสินทรัพย์รวม'
                : cash !== null && debt !== null && debt > cash
                ? 'หนี้มากกว่าเงินสด'
                : 'เงินสดครอบคลุมหนี้'}
            </span>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span>สัดส่วนหนี้เทียบสินทรัพย์รวม (เกณฑ์ &lt; 50%)</span>
              <span className="mono" style={{ color: '#b8412b', fontWeight: 700 }}>
                จุดเสี่ยง 50%
              </span>
            </div>
            <div style={{ position: 'relative' }}>
              <div className="hbar-track" style={{ height: 22 }}>
                <div
                  className={`hbar-fill ${dtaSafe ? 'amber' : 'red'}`}
                  style={{ width: `${clamp(dta ?? 0, 0, 100)}%` }}
                />
              </div>
              {/* 50% danger line */}
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: -4,
                  bottom: -4,
                  width: 2,
                  background: '#b8412b',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#84786b', marginTop: 4 }} className="mono">
              <span>0%</span>
              <span>จุดเสี่ยง 50%</span>
              <span>100%</span>
            </div>
          </div>
        </div>

        <div className="plain-thai-box">
          <div className="plain-thai-label">แปลเป็นภาษาคน:</div>
          หนี้คิดเป็น <strong className="mono">{formatPercent(dta)}</strong> ของสินทรัพย์ทั้งหมด
          {cash !== null && debt !== null && (
            <>
              {' '}
              • เงินสด <strong className="mono">{formatUsdCompact(cash)}</strong>{' '}
              {cash >= debt ? 'มากกว่า' : 'น้อยกว่า'}หนี้สินรวม{' '}
              <strong className="mono">{formatUsdCompact(debt)}</strong>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export const Slide07Valuation: React.FC<Slide5to8Props> = ({
  stock,
  valuation,
  params,
  onOpenDcfPanel,
  onChangeDcfBasis,
}) => {
  const mos = valuation.currentMarginOfSafetyPct;
  const targetMos = params.marginOfSafetyPct;
  const deepMos = valuation.deepMosPct;
  const isSafe = mos !== null && mos >= targetMos;

  // Dynamic gauge scale: -20% to max(60%, targetMos + 10%)
  const gaugeMax = Math.max(60, targetMos + 10);
  const gaugeSpan = gaugeMax - -20;
  const gaugePos = (val: number) => clamp(((val - -20) / gaugeSpan) * 100, 0, 100);
  const targetStart = gaugePos(targetMos);
  const targetEnd = gaugePos(Math.min(deepMos + 10, gaugeMax));
  const currentPos = mos !== null ? gaugePos(mos) : 0;

  return (
    <section id="slide-7" className="slide-card">
      <div className="slide-header-meta">
        <span>
          <strong className="slide-num-tag">07 / 08</strong> • ประเมินมูลค่า • OWNER EARNINGS DCF
        </span>
        <button
          type="button"
          className="btn-paper"
          style={{ padding: '2px 8px', fontSize: 11.5 }}
          onClick={onOpenDcfPanel}
        >
          <SlidersHorizontal size={12} /> แก้ไขสมมติฐาน DCF
        </button>
      </div>

      <h2 className="slide-title">เทียบราคาตลาด กับ มูลค่าจริง</h2>

      <div className="buffett-quote" style={{ marginBottom: 12 }}>
        <div className="buffett-quote-th">
          “ราคาคือสิ่งที่คุณจ่าย แต่มูลค่าคือสิ่งที่คุณได้รับ” — วอร์เรน บัฟเฟตต์
        </div>
      </div>

      <div className="assumptions-strip">
        <span>
          สมมติฐานคาดการณ์ {params.forecastYears} ปี: โต {params.growthRatePct.toFixed(1)}%/ปี •
          Discount {params.discountRatePct}% • Terminal {params.terminalMultiple}x
        </span>
        <span>
          ฐานคำนวณ:{' '}
          {valuation.basis === 'FCF'
            ? `FCF ล่าสุด (${formatUsdCompact(valuation.baseCashFlow)})`
            : valuation.basis === 'FCF_3Y_AVG'
            ? `FCF เฉลี่ย 3 ปี (${formatUsdCompact(valuation.baseCashFlow)})`
            : valuation.basis === 'NET_INCOME'
            ? `Net Income (${formatUsdCompact(valuation.baseCashFlow)})`
            : 'N/A'}{' '}
          + เงินสดสุทธิ
        </span>
      </div>

      {onChangeDcfBasis && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexWrap: 'wrap',
            marginBottom: 12,
            fontSize: 12.5,
          }}
        >
          <span style={{ color: '#5c5248', fontWeight: 600 }}>เลือกฐานคำนวณ DCF:</span>
          {(
            [
              { id: 'fcf', label: `FCF ปีล่าสุด (${formatUsdCompact(stock.financials.freeCashFlow)})` },
              {
                id: 'fcf_avg',
                label: `FCF เฉลี่ย 3 ปี (${formatUsdCompact(stock.financials.freeCashFlow3YAvg)})`,
              },
              {
                id: 'net_income',
                label: `กำไรสุทธิ Net Income (${formatUsdCompact(stock.financials.netIncomeTtm)})`,
              },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`btn-paper ${params.dcfBasisMode === opt.id ? 'active' : ''}`}
              style={{ padding: '4px 9px', fontSize: 12 }}
              onClick={() => onChangeDcfBasis(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {valuation.warning && (
        <div className="warning-box">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{valuation.warning}</span>
        </div>
      )}

      {valuation.capexNote && (
        <div
          style={{
            background: '#e7eef4',
            border: '1.3px solid #294c6f',
            color: '#1e3a56',
            padding: '9px 12px',
            fontSize: 12.5,
            marginBottom: 14,
          }}
        >
          {valuation.capexNote}
        </div>
      )}

      {/* Margin of Safety Callout & Gauge */}
      <div className="mos-callout-card">
        <div className="mos-callout-top">
          <span className="mos-callout-title">ส่วนลดปลอดภัย (Margin of Safety)</span>
          <span
            className="mos-callout-pct"
            style={{ color: isSafe ? '#2c6b47' : mos !== null && mos > 0 ? '#c2781f' : '#b8412b' }}
          >
            {mos !== null ? formatPercent(mos) : 'N/A'}
          </span>
        </div>

        <div className="mos-callout-sub">
          {valuation.intrinsicValuePerShare !== null ? (
            <>
              จ่าย <strong className="mono">{formatPrice(stock.price.current)}</strong> → ได้มูลค่าประเมิน{' '}
              <strong className="mono">{formatPrice(valuation.intrinsicValuePerShare)}</strong>{' '}
              (Upside{' '}
              <strong
                className="mono"
                style={{ color: (valuation.upsidePct ?? 0) >= 0 ? '#2c6b47' : '#b8412b' }}
              >
                {formatPercent(valuation.upsidePct, 1, true)}
              </strong>
              )
            </>
          ) : (
            'ไม่สามารถเทียบ Upside ได้ในขณะนี้'
          )}
        </div>

        <div className="mos-gauge-wrap">
          {/* Target zone label above */}
          <div
            style={{
              position: 'absolute',
              left: `${targetStart}%`,
              top: 2,
              fontSize: 11.5,
              fontWeight: 700,
              color: '#2c6b47',
              whiteSpace: 'nowrap',
              transform: targetStart > 65 ? 'translateX(-60%)' : 'none',
            }}
          >
            โซนปลอดภัยที่คุณตั้ง ({targetMos}%+)
          </div>

          <div className="mos-gauge-bar">
            <div
              className="mos-gauge-target-zone"
              style={{
                left: `${targetStart}%`,
                width: `${Math.max(4, targetEnd - targetStart)}%`,
              }}
            />
            {mos !== null && (
              <div
                className={`mos-gauge-marker ${isSafe ? 'safe' : ''}`}
                style={{ left: `${currentPos}%` }}
                title={`MoS ปัจจุบัน ${mos.toFixed(1)}%`}
              />
            )}
          </div>

          {mos !== null && (
            <div
              style={{
                position: 'absolute',
                left: `${currentPos}%`,
                bottom: 2,
                transform: 'translateX(-50%)',
                fontSize: 12,
                fontWeight: 700,
                color: isSafe ? '#2c6b47' : '#b8412b',
                whiteSpace: 'nowrap',
              }}
            >
              ตอนนี้ {mos.toFixed(1)}%
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Balance Scale */}
      <BalanceScaleSvg dcfPrice={valuation.intrinsicValuePerShare} marketPrice={stock.price.current} />
    </section>
  );
};

export const Slide08Verdict: React.FC<Slide5to8Props> = ({
  stock,
  valuation,
  params,
  qualitative,
}) => {
  const isRiskPassed = valuation.checklist.find((c) => c.key === 'RISK')?.passed ?? false;

  return (
    <section id="slide-8" className="slide-card">
      <div className="slide-header-meta">
        <span>
          <strong className="slide-num-tag">08 / 08</strong> • สรุปเช็กลิสต์สไตล์วอร์เรน บัฟเฟตต์
        </span>
        <span>
          MoS เป้าหมาย: <strong className="mono">{params.marginOfSafetyPct}%</strong>
        </span>
      </div>

      <h2 className="slide-title">
        ผ่าน {valuation.passedCount}/4 ข้อ • {valuation.verdictLabel}
      </h2>

      {/* 4-point Scorecard */}
      <div className="checklist-grid">
        {valuation.checklist.map((item) => (
          <div key={item.key} className={`check-tile ${item.passed ? 'pass' : 'fail'}`} title={item.detail}>
            <div className="check-tile-head">
              {item.passed ? '✓' : '!'} {item.label}
            </div>
            <div className="check-tile-val">{item.shortValue}</div>
          </div>
        ))}
      </div>

      {/* Risk summary bar */}
      <div className={`risk-strip ${isRiskPassed ? 'safe' : ''}`}>
        {isRiskPassed ? '✓ RISK ผ่านเกณฑ์: ' : '! RISK: '}
        {valuation.riskSummaryBullets.join(' • ')}
        {qualitative.source === 'gemini' && qualitative.riskTagline ? ` • ${qualitative.riskTagline}` : ''}
      </div>

      {/* Verdict Stamp + DCF/Market/Safe Zone Summary */}
      <div className="verdict-row">
        <div className={`verdict-stamp ${valuation.verdictType}`}>
          <div className="verdict-stamp-score">คำตัดสิน ({valuation.passedCount} จาก 4 ข้อ)</div>
          <div className="verdict-stamp-label">{valuation.verdictLabel}</div>
          <div style={{ fontSize: 12, color: '#5c5248', marginTop: 2 }}>{valuation.verdictSublabel}</div>
        </div>

        <div className="verdict-table">
          <div className="verdict-table-row">
            <span>มูลค่าจริง DCF</span>
            <strong className="mono" style={{ fontSize: 18 }}>
              {formatPrice(valuation.intrinsicValuePerShare)}
            </strong>
          </div>
          <div className="verdict-table-row">
            <span>ราคาตลาดวันนี้</span>
            <strong className="mono" style={{ fontSize: 18 }}>
              {formatPrice(stock.price.current)}
            </strong>
          </div>
          <div className="verdict-table-row">
            <span>
              โซนปลอดภัย (MoS {params.marginOfSafetyPct}%–{valuation.deepMosPct}%)
            </span>
            <strong className="mono" style={{ fontSize: 17, color: '#2c6b47' }}>
              {valuation.deepSupportPrice !== null && valuation.safePriceTarget !== null
                ? `${formatPrice(valuation.deepSupportPrice)} – ${formatPrice(valuation.safePriceTarget)}`
                : 'N/A'}
            </strong>
          </div>
        </div>
      </div>

      {/* Price Map */}
      <div className="price-map-box">
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, marginBottom: 8 }}>
          แผนที่ราคาเทียบโซนปลอดภัย (อ้างอิงเพื่อการศึกษา)
        </div>
        <PriceMapSvg
          marketPrice={stock.price.current}
          dcfPrice={valuation.intrinsicValuePerShare}
          safePrice={valuation.safePriceTarget}
          deepSupportPrice={valuation.deepSupportPrice}
          mosPct={params.marginOfSafetyPct}
          deepMosPct={valuation.deepMosPct}
        />

        {valuation.midSupportPrice !== null && valuation.deepSupportPrice !== null && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 18,
              flexWrap: 'wrap',
              fontSize: 12.5,
              color: '#5c5248',
              marginTop: 8,
              paddingTop: 8,
              borderTop: '1px dashed #d9cebc',
            }}
          >
            <span>
              แนวรับกลางอ้างอิง:{' '}
              <strong className="mono" style={{ color: '#1f1b18' }}>
                {formatPrice(valuation.midSupportPrice)}
              </strong>
            </span>
            <span>
              แนวรับลึก (MoS {valuation.deepMosPct}%):{' '}
              <strong className="mono" style={{ color: '#2c6b47' }}>
                {formatPrice(valuation.deepSupportPrice)}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Checklist Detail Accordion-style breakdown */}
      <div
        style={{
          marginTop: 14,
          padding: '10px 14px',
          background: '#f4eee1',
          border: '1px dashed #c4b7a3',
          fontSize: 12.5,
          color: '#5c5248',
        }}
      >
        <div style={{ fontWeight: 700, marginBottom: 4, color: '#1f1b18' }}>รายละเอียดเกณฑ์เช็กลิสต์:</div>
        {valuation.checklist.map((c) => (
          <div key={c.key} style={{ marginBottom: 2 }}>
            <strong className="mono">{c.passed ? '✓' : '!'} {c.label}:</strong> {c.detail}
          </div>
        ))}
      </div>

      <div className="disclaimer-note">
        เพื่อการศึกษาเท่านั้น ไม่ใช่คำแนะนำการลงทุน • ข้อมูลตลาดจาก Yahoo Finance
      </div>
    </section>
  );
};
