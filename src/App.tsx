import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';
import { QualitativeAnalysis, StockAnalysisData, ValuationParams } from './types/stock';
import { calculateValuation, createDefaultValuationParams } from './utils/valuation';
import { buildRuleBasedQualitative } from './utils/qualitative';
import { SLIDE_SECTIONS, TopControls } from './components/TopControls';
import {
  Slide01Overview,
  Slide02Sentiment,
  Slide03BusinessModel,
  Slide04Moat,
} from './components/slides/Slides1to4';
import {
  Slide05Financials,
  Slide06Ratios,
  Slide07Valuation,
  Slide08Verdict,
} from './components/slides/Slides5to8';
import { AiSettingsModal } from './components/AiSettingsModal';

const STORAGE_AI_KEY = 'buffett_us_stock_gemini_key';

function getInitialFromUrl(): { symbol: string; mos: number } {
  const sp = new URLSearchParams(window.location.search);
  const sym = (sp.get('ticker') || 'NVO').trim().toUpperCase();
  const mosRaw = Number(sp.get('mos'));
  const mos = !Number.isNaN(mosRaw) && mosRaw >= 0 && mosRaw <= 75 && sp.get('mos') !== null ? mosRaw : 25;
  return { symbol: sym || 'NVO', mos };
}

export function App() {
  const initial = useMemo(() => getInitialFromUrl(), []);

  const [symbol, setSymbol] = useState<string>(initial.symbol);
  const [stock, setStock] = useState<StockAnalysisData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [params, setParams] = useState<ValuationParams>({
    marginOfSafetyPct: initial.mos,
    growthRatePct: 12,
    discountRatePct: 10,
    terminalMultiple: 20,
    forecastYears: 5,
    dcfBasisMode: 'fcf',
  });

  const [viewMode, setViewMode] = useState<'report' | 'slides'>('report');
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [showDcfPanel, setShowDcfPanel] = useState<boolean>(false);

  // Optional Gemini AI state
  const [userApiKey, setUserApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_AI_KEY) || '';
    } catch {
      return '';
    }
  });
  const [aiModalOpen, setAiModalOpen] = useState<boolean>(false);
  const [aiQualitative, setAiQualitative] = useState<QualitativeAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const fetchStock = useCallback(
    async (targetSymbol: string, keepMosPct?: number) => {
      const clean = targetSymbol.trim().toUpperCase();
      if (!clean) return;
      setSymbol(clean);
      setLoading(true);
      setError(null);
      setAiQualitative(null);
      setAiError(null);

      try {
        const res = await fetch(`/api/stock?ticker=${encodeURIComponent(clean)}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'ไม่สามารถดึงข้อมูลหุ้นได้');
        }
        const stockData = data as StockAnalysisData;
        setStock(stockData);
        setParams((prev) =>
          createDefaultValuationParams(stockData, keepMosPct ?? prev.marginOfSafetyPct)
        );
        setActiveSlideIndex(0);
      } catch (err: any) {
        setError(err?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchStock(initial.symbol, initial.mos);
  }, [fetchStock, initial.symbol, initial.mos]);

  const valuation = useMemo(() => {
    if (!stock) return null;
    return calculateValuation(stock, params);
  }, [stock, params]);

  const ruleQualitative = useMemo(() => {
    if (!stock || !valuation) return null;
    return buildRuleBasedQualitative(stock, valuation);
  }, [stock, valuation]);

  const qualitative = aiQualitative || ruleQualitative;

  const runGeminiAnalysis = useCallback(
    async (targetStock: StockAnalysisData, targetVal: ReturnType<typeof calculateValuation>, overrideKey?: string) => {
      const effectiveKey = overrideKey !== undefined ? overrideKey : userApiKey;
      if (!effectiveKey && !targetStock.aiAvailableOnServer) return;

      setAiLoading(true);
      setAiError(null);
      try {
        const res = await fetch('/api/ai-analysis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stock: targetStock,
            valuation: targetVal,
            userApiKey: effectiveKey || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          const msg = data?.detail ? `${data?.error || 'AI วิเคราะห์ไม่สำเร็จ'} (${data.detail.slice(0, 120)})` : data?.error || data?.message || 'AI วิเคราะห์ไม่สำเร็จ';
          throw new Error(msg);
        }
        setAiQualitative(data as QualitativeAnalysis);
      } catch (err: any) {
        setAiError(err?.message || 'ไม่สามารถเชื่อมต่อ Gemini AI ได้');
      } finally {
        setAiLoading(false);
      }
    },
    [userApiKey]
  );

  // Auto-trigger Gemini AI when a new stock loads IF a key is already configured (server or browser)
  useEffect(() => {
    if (!stock || !valuation) return;
    if (userApiKey || stock.aiAvailableOnServer) {
      runGeminiAnalysis(stock, valuation);
    }
    // Only trigger when stock symbol changes (not on every MoS slider tick!)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stock?.meta.symbol]);

  // Keyboard arrow navigation in Slide Mode
  useEffect(() => {
    if (viewMode !== 'slides') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') {
        setActiveSlideIndex((prev) => Math.min(SLIDE_SECTIONS.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setActiveSlideIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode]);

  const handleSaveApiKey = (nextKey: string) => {
    setUserApiKey(nextKey);
    try {
      if (nextKey) localStorage.setItem(STORAGE_AI_KEY, nextKey);
      else localStorage.removeItem(STORAGE_AI_KEY);
    } catch {
      // ignore storage quota errors
    }
    if (!nextKey && !stock?.aiAvailableOnServer) {
      setAiQualitative(null);
    }
  };

  const handleUpdateParams = (next: Partial<ValuationParams>) => {
    setParams((prev) => ({ ...prev, ...next }));
  };

  const handleResetDcf = () => {
    if (!stock) return;
    setParams((prev) => createDefaultValuationParams(stock, prev.marginOfSafetyPct));
  };

  const handleJumpToSlide = (idx: number) => {
    setActiveSlideIndex(idx);
    if (viewMode === 'report') {
      const el = document.getElementById(SLIDE_SECTIONS[idx].id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const slidesList =
    stock && valuation && qualitative
      ? [
          <Slide01Overview
            key="s1"
            stock={stock}
            valuation={valuation}
            qualitative={qualitative}
            onOpenAiModal={() => setAiModalOpen(true)}
          />,
          <Slide02Sentiment
            key="s2"
            stock={stock}
            valuation={valuation}
            qualitative={qualitative}
            onOpenAiModal={() => setAiModalOpen(true)}
          />,
          <Slide03BusinessModel
            key="s3"
            stock={stock}
            valuation={valuation}
            qualitative={qualitative}
            onOpenAiModal={() => setAiModalOpen(true)}
          />,
          <Slide04Moat
            key="s4"
            stock={stock}
            valuation={valuation}
            qualitative={qualitative}
            onOpenAiModal={() => setAiModalOpen(true)}
          />,
          <Slide05Financials
            key="s5"
            stock={stock}
            valuation={valuation}
            params={params}
            qualitative={qualitative}
            onOpenDcfPanel={() => setShowDcfPanel(true)}
          />,
          <Slide06Ratios
            key="s6"
            stock={stock}
            valuation={valuation}
            params={params}
            qualitative={qualitative}
            onOpenDcfPanel={() => setShowDcfPanel(true)}
          />,
          <Slide07Valuation
            key="s7"
            stock={stock}
            valuation={valuation}
            params={params}
            qualitative={qualitative}
            onOpenDcfPanel={() => setShowDcfPanel(true)}
            onChangeDcfBasis={(mode) => handleUpdateParams({ dcfBasisMode: mode })}
          />,
          <Slide08Verdict
            key="s8"
            stock={stock}
            valuation={valuation}
            params={params}
            qualitative={qualitative}
            onOpenDcfPanel={() => setShowDcfPanel(true)}
          />,
        ]
      : [];

  return (
    <div className="app-shell">
      <TopControls
        currentSymbol={symbol}
        loading={loading}
        onSelectSymbol={(sym) => fetchStock(sym)}
        params={params}
        onUpdateParams={handleUpdateParams}
        onResetDcf={handleResetDcf}
        valuation={valuation}
        currentPrice={stock?.price.current ?? null}
        viewMode={viewMode}
        onToggleViewMode={setViewMode}
        activeSlideIndex={activeSlideIndex}
        onJumpToSlide={handleJumpToSlide}
        showDcfPanel={showDcfPanel}
        onToggleDcfPanel={() => setShowDcfPanel((v) => !v)}
        onOpenAiModal={() => setAiModalOpen(true)}
        isAiEnhanced={qualitative?.source === 'gemini'}
        aiLoading={aiLoading}
      />

      <main className="main-container">
        {loading && (
          <div className="state-card">
            <div className="spinner" />
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700 }}>
              กำลังดึงงบการเงินและวิเคราะห์หุ้น {symbol}...
            </div>
            <p style={{ fontSize: 13.5, color: '#5c5248', marginTop: 6 }}>
              กำลังรวบรวมราคา 52 สัปดาห์, งบ 4 ปี, กระแสเงินสดอิสระ (FCF), อัตราส่วนบัฟเฟตต์ และคำนวณ Owner Earnings DCF
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="state-card">
            <AlertCircle size={36} color="#b8412b" style={{ marginBottom: 10 }} />
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: '#b8412b' }}>
              {error}
            </div>
            <p style={{ fontSize: 13.5, color: '#5c5248', marginTop: 8 }}>
              ลองพิมพ์ชื่อสัญลักษณ์หุ้นตลาดสหรัฐฯ เช่น <strong>NVO</strong>, <strong>AAPL</strong>,{' '}
              <strong>MSFT</strong>, <strong>NVDA</strong> หรือเลือกจากปุ่มหุ้นตัวอย่างด้านบน
            </p>
            <button
              type="button"
              className="btn-paper active"
              style={{ marginTop: 10 }}
              onClick={() => fetchStock('NVO')}
            >
              โหลดตัวอย่างหุ้น NVO
            </button>
          </div>
        )}

        {!loading && !error && slidesList.length === 8 && (
          <>
            {viewMode === 'report' ? (
              <div className="slide-stack">{slidesList}</div>
            ) : (
              <div>
                {slidesList[activeSlideIndex]}
                <div className="slide-pager">
                  <button
                    type="button"
                    className="btn-paper"
                    disabled={activeSlideIndex === 0}
                    onClick={() => setActiveSlideIndex((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft size={15} /> สไลด์ก่อนหน้า
                  </button>

                  <div className="slide-dots">
                    {SLIDE_SECTIONS.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        className={`slide-dot ${activeSlideIndex === idx ? 'active' : ''}`}
                        onClick={() => setActiveSlideIndex(idx)}
                      >
                        {s.num}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="btn-paper active"
                    disabled={activeSlideIndex === slidesList.length - 1}
                    onClick={() => setActiveSlideIndex((i) => Math.min(slidesList.length - 1, i + 1))}
                  >
                    สไลด์ถัดไป <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <AiSettingsModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        userApiKey={userApiKey}
        aiAvailableOnServer={Boolean(stock?.aiAvailableOnServer)}
        isAiActive={qualitative?.source === 'gemini'}
        aiLoading={aiLoading}
        aiError={aiError}
        onSaveKey={handleSaveApiKey}
        onRunAiNow={(overrideKey) => {
          if (stock && valuation) {
            runGeminiAnalysis(stock, valuation, overrideKey);
          }
        }}
      />
    </div>
  );
}

export default App;
