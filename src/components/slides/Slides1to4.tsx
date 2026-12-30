import React from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { QualitativeAnalysis, StockAnalysisData, ValuationResult } from '../../types/stock';
import { formatPrice, formatThaiDate, formatUsdCompact } from '../../utils/format';
import { CastleMoatSvg, PriceHistoryChart } from '../charts/Visuals';

interface SlideProps {
  stock: StockAnalysisData;
  valuation: ValuationResult;
  qualitative: QualitativeAnalysis;
  onOpenAiModal: () => void;
}

export const Slide01Overview: React.FC<SlideProps> = ({ stock, valuation, qualitative }) => {
  const { meta, price, financials } = stock;
  const isNearHigh = price.dropFromHighPct > -5;

  const maxMetric = Math.max(
    Math.abs(financials.freeCashFlow ?? 0),
    Math.abs(financials.totalCash ?? 0),
    Math.abs(financials.totalDebt ?? 0),
    1
  );

  const widthPct = (val: number | null) =>
    val === null ? 0 : Math.min(100, Math.max(4, (Math.abs(val) / maxMetric) * 100));

  return (
    <section id="slide-1" className="slide-card">
      <div className="slide-header-meta">
        <span>
          <strong className="slide-num-tag">01 / 08</strong> • {meta.symbol} ({meta.exchange}) •{' '}
          {formatThaiDate(meta.asOfDate)}
        </span>
        <span>{meta.companyName}</span>
      </div>

      <h2 className="slide-title">{qualitative.headlineHook}</h2>

      {meta.financialCurrency !== 'USD' && (
        <div
          style={{
            fontSize: 12,
            color: '#5c5248',
            background: '#f4eee1',
            border: '1px dashed #c4b7a3',
            padding: '5px 10px',
            marginBottom: 12,
          }}
        >
          หมายเหตุ ADR: งบการเงินรายงานเป็นสกุล <strong>{meta.financialCurrency}</strong> ระบบแปลงเป็น{' '}
          <strong>USD</strong> อัตโนมัติ (อัตราแลกเปลี่ยน{' '}
          <span className="mono">{meta.fxRateToUsd.toFixed(4)}</span>) เพื่อเทียบราคาตลาด USD อย่างแม่นยำ
        </div>
      )}

      <div className="s01-hero">
        <div className={`s01-drop-box ${isNearHigh ? 'positive' : ''}`}>
          <div className="s01-big-pct">
            {price.dropFromHighPct > 0 ? `+${price.dropFromHighPct.toFixed(1)}%` : `${price.dropFromHighPct.toFixed(1)}%`}
          </div>
          <div className="s01-drop-caption">
            {price.dropFromHighPct <= -1 ? 'ปรับลงจากจุดสูงสุด 52 สัปดาห์' : 'เทียบจุดสูงสุด 52 สัปดาห์'} ({formatPrice(price.fiftyTwoWeekHigh)})
          </div>
        </div>

        <div className="s01-price-table">
          <div className="s01-price-row">
            <span className="s01-price-label">52W HIGH</span>
            <span className="s01-price-val">{formatPrice(price.fiftyTwoWeekHigh)}</span>
          </div>
          <div className="s01-price-row">
            <span className="s01-price-label">ราคาตลาดวันนี้</span>
            <span className="s01-price-val current">{formatPrice(price.current)}</span>
          </div>
        </div>
      </div>

      <div className="s01-chart-box">
        <PriceHistoryChart
          points={stock.priceHistory}
          high52w={price.fiftyTwoWeekHigh}
          currentPrice={price.current}
        />
      </div>

      <div className="s01-cash-card">
        <div className="s01-cash-title">เงินสดอิสระเทียบหนี้และมูลค่าจริง</div>

        <div className="hbar-row">
          <span>เงินสดอิสระ/ปี</span>
          <div className="hbar-track">
            <div
              className={`hbar-fill ${(financials.freeCashFlow ?? 0) >= 0 ? 'green' : 'red'}`}
              style={{ width: `${widthPct(financials.freeCashFlow)}%` }}
            />
          </div>
          <span className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
            {formatUsdCompact(financials.freeCashFlow)}
          </span>
        </div>

        <div className="hbar-row">
          <span>เงินสดในมือ</span>
          <div className="hbar-track">
            <div className="hbar-fill blue" style={{ width: `${widthPct(financials.totalCash)}%` }} />
          </div>
          <span className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
            {formatUsdCompact(financials.totalCash)}
          </span>
        </div>

        <div className="hbar-row" style={{ marginBottom: 0 }}>
          <span>หนี้สินรวม</span>
          <div className="hbar-track">
            <div className="hbar-fill amber" style={{ width: `${widthPct(financials.totalDebt)}%` }} />
          </div>
          <span className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
            {formatUsdCompact(financials.totalDebt)}
          </span>
        </div>

        <div className="s01-dcf-strip">
          <span>
            ตลาด <span className="mono">{formatPrice(price.current)}</span> vs มูลค่า DCF{' '}
            <span className="mono" style={{ color: '#2c6b47' }}>
              {formatPrice(valuation.intrinsicValuePerShare)}
            </span>
          </span>
          <span>
            มูลค่าตลาด (Market Cap): <span className="mono">{formatUsdCompact(price.marketCap)}</span>
          </span>
        </div>
      </div>
    </section>
  );
};

export const Slide02Sentiment: React.FC<SlideProps> = ({ stock, qualitative, onOpenAiModal }) => {
  const { sentimentVsFundamentals } = qualitative;

  return (
    <section id="slide-2" className="slide-card">
      <div className="slide-header-meta">
        <span>
          <strong className="slide-num-tag">02 / 08</strong> • กฎข้อแรกของวอร์เรน บัฟเฟตต์
        </span>
        <button
          type="button"
          className={`btn-paper ${qualitative.source === 'gemini' ? 'ai-active' : ''}`}
          style={{ padding: '2px 8px', fontSize: 11.5 }}
          onClick={onOpenAiModal}
        >
          <Sparkles size={12} />
          {qualitative.source === 'gemini' ? 'สรุปโดย Gemini AI' : 'สรุปอัตโนมัติ (คลิกเสริม AI)'}
        </button>
      </div>

      <h2 className="slide-title">แยกข่าวอารมณ์ตลาด vs พื้นฐานจริง</h2>
      <p className="slide-subtitle">
        มือใหม่ต้องแยกให้ออก: ข่าวรายวันทำให้ราคาผันผวน แต่กำไรและเงินสดจริงกำหนดมูลค่าระยะยาว
      </p>

      <div className="two-col-grid">
        <div className="opinion-col">
          <div className="opinion-col-head red">✕ {sentimentVsFundamentals.marketSentimentTitle}</div>
          <div className="opinion-list">
            {sentimentVsFundamentals.marketSentimentPoints.map((pt, i) => (
              <div key={i} className="opinion-item">
                <span className="opinion-num">{String(i + 1).padStart(2, '0')}</span>
                <span>{pt}</span>
              </div>
            ))}
          </div>
          <div className="opinion-footer red">{sentimentVsFundamentals.marketSentimentFooter}</div>
        </div>

        <div className="opinion-col">
          <div className="opinion-col-head green">✓ {sentimentVsFundamentals.fundamentalsTitle}</div>
          <div className="opinion-list">
            {sentimentVsFundamentals.fundamentalsPoints.map((pt, i) => (
              <div key={i} className="opinion-item">
                <span className="opinion-num">{String(i + 1).padStart(2, '0')}</span>
                <span>{pt}</span>
              </div>
            ))}
          </div>
          <div className="opinion-footer green">{sentimentVsFundamentals.fundamentalsFooter}</div>
        </div>
      </div>

      {stock.news.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#84786b', marginBottom: 6 }}>
            พาดหัวข่าวล่าสุดของ {stock.meta.symbol} (จาก Yahoo Finance):
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {stock.news.slice(0, 3).map((item, idx) => (
              <a
                key={idx}
                href={item.link}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '7px 10px',
                  border: '1px solid #d9cebc',
                  background: '#fffdf9',
                  color: '#1f1b18',
                  textDecoration: 'none',
                  fontSize: 12.5,
                }}
              >
                <span>
                  {item.title}{' '}
                  <span style={{ color: '#84786b' }}>({item.publisher})</span>
                </span>
                <ExternalLink size={13} color="#84786b" style={{ flexShrink: 0 }} />
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export const Slide03BusinessModel: React.FC<SlideProps> = ({ stock, qualitative }) => {
  const { businessModel } = qualitative;
  const [step1, step2, step3] = businessModel.steps;

  return (
    <section id="slide-3" className="slide-card">
      <div className="slide-header-meta">
        <span>
          <strong className="slide-num-tag">03 / 08</strong> • เข้าใจธุรกิจก่อนเปิดงบ
        </span>
        <span>{stock.meta.sector || 'US Equity'}</span>
      </div>

      <h2 className="slide-title">{businessModel.subtitle}</h2>

      <div className="bm-step">
        <div className="bm-step-head">
          <div className="bm-circle">1</div>
          <div className="bm-step-title">{step1.title}</div>
        </div>
        <p className="bm-step-desc">{step1.description}</p>
        <div className="bm-step-highlight">{step1.highlight}</div>
      </div>

      <div className="bm-step">
        <div className="bm-step-head">
          <div className="bm-circle" style={{ background: '#c2781f' }}>
            2
          </div>
          <div className="bm-step-title">
            {step2.title}{' '}
            {step2.badge && (
              <span
                style={{
                  fontSize: 11.5,
                  padding: '2px 7px',
                  border: '1px solid #c2781f',
                  background: '#f9eed8',
                  color: '#99570c',
                  marginLeft: 6,
                }}
              >
                {step2.badge}
              </span>
            )}
          </div>
        </div>
        <p className="bm-step-desc">{step2.description}</p>
        <div className="bm-step-highlight">{step2.highlight}</div>
      </div>

      <div className="bm-split" style={{ marginBottom: 12 }}>
        <div className="bm-step" style={{ marginBottom: 0 }}>
          <div className="bm-step-head">
            <div className="bm-circle" style={{ background: '#b8412b' }}>
              3
            </div>
            <div className="bm-step-title">{step3.title}</div>
          </div>
          <p className="bm-step-desc">{step3.description}</p>
          <div className="bm-step-highlight">{step3.highlight}</div>
        </div>

        <div className="bm-fcf-box">
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#2c6b47' }}>
            กระแสเงินสดอิสระจริง
          </div>
          <div className="mono" style={{ fontSize: 26, fontWeight: 700, color: '#1f1b18' }}>
            FCF {formatUsdCompact(stock.financials.freeCashFlow, true)}/ปี
          </div>
          <div style={{ fontSize: 12, color: '#5c5248' }}>{businessModel.fcfNote}</div>
        </div>
      </div>

      <div className="bm-bottom-bar">{businessModel.bottomSummary}</div>
    </section>
  );
};

export const Slide04Moat: React.FC<SlideProps> = ({ valuation, qualitative }) => {
  const moatCheck = valuation.checklist.find((c) => c.key === 'MOAT');
  const moatStrong = Boolean(moatCheck?.passed);

  return (
    <section id="slide-4" className="slide-card">
      <div className="slide-header-meta">
        <span>
          <strong className="slide-num-tag">04 / 08</strong> • หัวใจหุ้นแกร่งแบบบัฟเฟตต์
        </span>
        <span className={`ratio-badge ${moatStrong ? 'pass' : 'warn'}`}>
          {moatStrong ? 'ผ่านเกณฑ์คูเมือง' : 'ต้องตรวจคูเมืองเพิ่ม'}
        </span>
      </div>

      <h2 className="slide-title">ปราสาทธุรกิจมี "คูเมือง" แค่ไหน?</h2>

      <div className="buffett-quote">
        <div className="buffett-quote-th">
          “ลงทุนในปราสาทธุรกิจ ที่มีคูเมืองป้องกันคู่แข่ง”
        </div>
        <div className="buffett-quote-en">
          Economic Castles Protected by Unbreachable Moats — Warren Buffett
        </div>
      </div>

      <div className="castle-stage">
        <CastleMoatSvg strong={moatStrong} />
      </div>

      <div className="two-col-grid">
        <div className="moat-box">
          <h4 style={{ color: '#2c6b47' }}>✓ จุดแข็งของปราสาท</h4>
          <ul>
            {qualitative.moat.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>

        <div className="moat-box">
          <h4 style={{ color: '#b8412b' }}>! จุดที่ต้องระวัง</h4>
          <ul>
            {qualitative.moat.watchpoints.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      </div>

      <div
        style={{
          marginTop: 14,
          padding: '9px 14px',
          background: moatStrong ? '#e7f0e9' : '#f9eed8',
          border: `1.5px solid ${moatStrong ? '#2c6b47' : '#c2781f'}`,
          fontSize: 13.5,
          fontWeight: 600,
          textAlign: 'center',
        }}
      >
        {qualitative.moat.verdictText}
      </div>
    </section>
  );
};
