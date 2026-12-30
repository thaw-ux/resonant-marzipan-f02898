import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Sparkles,
  LayoutList,
  Presentation,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { DcfBasisMode, SearchResultItem, ValuationParams, ValuationResult } from '../types/stock';
import { formatPrice } from '../utils/format';

export const POPULAR_TICKERS = [
  { symbol: 'NVO', label: 'NVO (ตัวอย่างในคลิป)' },
  { symbol: 'AAPL', label: 'AAPL' },
  { symbol: 'MSFT', label: 'MSFT' },
  { symbol: 'NVDA', label: 'NVDA' },
  { symbol: 'GOOGL', label: 'GOOGL' },
  { symbol: 'KO', label: 'KO' },
  { symbol: 'COST', label: 'COST' },
  { symbol: 'META', label: 'META' },
];

export const SLIDE_SECTIONS = [
  { id: 'slide-1', num: '01', label: 'ภาพรวมราคา' },
  { id: 'slide-2', num: '02', label: 'ข่าว vs พื้นฐาน' },
  { id: 'slide-3', num: '03', label: 'โมเดลธุรกิจ' },
  { id: 'slide-4', num: '04', label: 'ปราสาทคูเมือง' },
  { id: 'slide-5', num: '05', label: 'งบ 4 ปี' },
  { id: 'slide-6', num: '06', label: 'อัตราส่วน' },
  { id: 'slide-7', num: '07', label: 'ตาชั่ง DCF' },
  { id: 'slide-8', num: '08', label: 'คำตัดสิน' },
];

interface TopControlsProps {
  currentSymbol: string;
  loading: boolean;
  onSelectSymbol: (symbol: string) => void;
  params: ValuationParams;
  onUpdateParams: (next: Partial<ValuationParams>) => void;
  onResetDcf: () => void;
  valuation: ValuationResult | null;
  currentPrice: number | null;
  viewMode: 'report' | 'slides';
  onToggleViewMode: (mode: 'report' | 'slides') => void;
  activeSlideIndex: number;
  onJumpToSlide: (idx: number) => void;
  showDcfPanel: boolean;
  onToggleDcfPanel: () => void;
  onOpenAiModal: () => void;
  isAiEnhanced: boolean;
  aiLoading: boolean;
}

export const TopControls: React.FC<TopControlsProps> = ({
  currentSymbol,
  loading,
  onSelectSymbol,
  params,
  onUpdateParams,
  onResetDcf,
  valuation,
  currentPrice,
  viewMode,
  onToggleViewMode,
  activeSlideIndex,
  onJumpToSlide,
  showDcfPanel,
  onToggleDcfPanel,
  onOpenAiModal,
  isAiEnhanced,
  aiLoading,
}) => {
  const [query, setQuery] = useState(currentSymbol);
  const [suggestions, setSuggestions] = useState<SearchResultItem[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuery(currentSymbol);
  }, [currentSymbol]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.toUpperCase() === currentSymbol.toUpperCase()) {
      setSuggestions([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(Array.isArray(data.results) ? data.results : []);
        }
      } catch {
        // ignore search errors while typing
      } finally {
        setSearching(false);
      }
    }, 260);

    return () => window.clearTimeout(timer);
  }, [query, currentSymbol]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim().toUpperCase();
    if (!trimmed) return;
    setDropdownOpen(false);
    // If exact ticker-like string, submit directly; otherwise use top suggestion if available
    if (/^[A-Z0-9-]{1,6}$/.test(trimmed) || suggestions.length === 0) {
      onSelectSymbol(trimmed);
    } else {
      onSelectSymbol(suggestions[0].symbol);
    }
  };

  const handlePickSuggestion = (sym: string) => {
    setQuery(sym);
    setDropdownOpen(false);
    onSelectSymbol(sym);
  };

  const mosPresets = [15, 20, 25, 30, 40];

  return (
    <header className="top-workbench">
      <div className="workbench-inner">
        {/* Row 1: Brand + Search + Mode / AI buttons */}
        <div className="workbench-row">
          <div className="brand-block">
            <div className="brand-stamp">WB</div>
            <div>
              <div className="brand-title">Buffett US Stock</div>
              <div className="brand-sub">วิเคราะห์หุ้นสหรัฐฯ 8 ขั้นตอน • Owner Earnings DCF</div>
            </div>
          </div>

          <div className="search-wrap" ref={searchBoxRef}>
            <form className="search-form" onSubmit={handleSubmit}>
              <div className="search-input-box">
                <Search size={16} color="#84786b" />
                <input
                  type="text"
                  className="search-input"
                  value={query}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setDropdownOpen(true);
                  }}
                  placeholder="พิมพ์ชื่อหุ้นสหรัฐฯ หรือ Ticker เช่น NVO, AAPL, Apple..."
                  aria-label="ค้นหาหุ้นสหรัฐฯ"
                />
              </div>
              <button type="submit" className="search-btn" disabled={loading}>
                {loading ? 'กำลังดึงงบ...' : 'วิเคราะห์'}
              </button>
            </form>

            {dropdownOpen && (suggestions.length > 0 || searching) && (
              <div className="search-dropdown">
                {searching && suggestions.length === 0 && (
                  <div style={{ padding: '10px 12px', fontSize: 12.5, color: '#84786b' }}>
                    กำลังค้นหาหุ้นตลาดสหรัฐฯ...
                  </div>
                )}
                {suggestions.map((item) => (
                  <button
                    key={item.symbol}
                    type="button"
                    className="search-item"
                    onClick={() => handlePickSuggestion(item.symbol)}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="search-item-sym">{item.symbol}</div>
                      <div className="search-item-name">{item.longName || item.shortName}</div>
                    </div>
                    <span className="search-item-exch">{item.exchange}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="toolbar-actions">
            <button
              type="button"
              className={`btn-paper ${viewMode === 'report' ? 'active' : ''}`}
              onClick={() => onToggleViewMode('report')}
              title="ดูรายงานยาวทั้ง 8 ส่วน"
            >
              <LayoutList size={14} /> รายงานยาว
            </button>
            <button
              type="button"
              className={`btn-paper ${viewMode === 'slides' ? 'active' : ''}`}
              onClick={() => onToggleViewMode('slides')}
              title="ดูทีละสไลด์ 01/08 ถึง 08/08"
            >
              <Presentation size={14} /> โหมดสไลด์
            </button>
            <button
              type="button"
              className={`btn-paper ${isAiEnhanced ? 'ai-active' : ''}`}
              onClick={onOpenAiModal}
            >
              <Sparkles size={14} />
              {aiLoading ? 'AI กำลังวิเคราะห์...' : isAiEnhanced ? 'AI ทำงานแล้ว' : 'ตั้งค่า AI'}
            </button>
          </div>
        </div>

        {/* Row 2: Popular US Stock Chips */}
        <div className="presets-row">
          <span>หุ้นตัวอย่าง:</span>
          {POPULAR_TICKERS.map((p) => (
            <button
              key={p.symbol}
              type="button"
              className={`preset-chip ${currentSymbol === p.symbol ? 'current' : ''}`}
              onClick={() => onSelectSymbol(p.symbol)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Row 3: Custom Margin of Safety Bar + DCF Toggle */}
        <div className="mos-bar">
          <div className="mos-label-group">
            <ShieldCheck size={17} color="#99570c" />
            <span className="mos-title">ส่วนลดปลอดภัย (MoS):</span>
            <div className="mos-input-wrap">
              <input
                type="number"
                className="mos-number-input"
                min={0}
                max={75}
                step={1}
                value={params.marginOfSafetyPct}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val)) {
                    onUpdateParams({ marginOfSafetyPct: Math.min(75, Math.max(0, val)) });
                  }
                }}
                aria-label="กำหนดเปอร์เซ็นต์ราคาปลอดภัย"
              />
              <span className="mono" style={{ fontWeight: 700, fontSize: 13 }}>
                %
              </span>
            </div>
            <input
              type="range"
              className="mos-slider"
              min={5}
              max={60}
              step={1}
              value={Math.min(60, Math.max(5, params.marginOfSafetyPct))}
              onChange={(e) => onUpdateParams({ marginOfSafetyPct: Number(e.target.value) })}
              aria-label="สไลเดอร์ส่วนลดปลอดภัย"
            />
          </div>

          <div className="mos-quick-btns">
            {mosPresets.map((pct) => (
              <button
                key={pct}
                type="button"
                className={`mos-pill ${params.marginOfSafetyPct === pct ? 'active' : ''}`}
                onClick={() => onUpdateParams({ marginOfSafetyPct: pct })}
              >
                {pct}%
              </button>
            ))}
          </div>

          <div className="mos-live-readout">
            {valuation && valuation.safePriceTarget !== null && (
              <span className="mos-safe-badge">
                ราคาปลอดภัย ({params.marginOfSafetyPct}%):{' '}
                <strong className="mono" style={{ color: '#2c6b47' }}>
                  {formatPrice(valuation.safePriceTarget)}
                </strong>
                {currentPrice !== null && (
                  <span style={{ color: '#84786b', marginLeft: 6 }}>
                    (ตลาด <span className="mono">{formatPrice(currentPrice)}</span>)
                  </span>
                )}
              </span>
            )}
            <button
              type="button"
              className={`btn-paper ${showDcfPanel ? 'active' : ''}`}
              onClick={onToggleDcfPanel}
            >
              <SlidersHorizontal size={13} /> ปรับค่า DCF
            </button>
          </div>
        </div>

        {/* Collapsible DCF Parameters Drawer */}
        {showDcfPanel && (
          <div className="dcf-drawer">
            <div className="dcf-field">
              <label>ฐานกระแสเงินสด (DCF Basis)</label>
              <select
                value={params.dcfBasisMode}
                onChange={(e) => onUpdateParams({ dcfBasisMode: e.target.value as DcfBasisMode })}
                style={{
                  border: '1.5px solid var(--border-soft)',
                  padding: '6px 8px',
                  fontFamily: 'var(--font-sans)',
                  fontSize: 13,
                  fontWeight: 600,
                  background: 'var(--bg-paper)',
                  color: 'var(--ink-primary)',
                }}
              >
                <option value="fcf">FCF ปีล่าสุด (Audited)</option>
                <option value="fcf_avg">FCF เฉลี่ย 3 ปี</option>
                <option value="net_income">กำไรสุทธิ (Net Income)</option>
              </select>
            </div>
            <div className="dcf-field">
              <label>อัตราเติบโตคาดการณ์ (Growth %/ปี)</label>
              <input
                type="number"
                step={0.5}
                min={-10}
                max={40}
                value={params.growthRatePct}
                onChange={(e) => onUpdateParams({ growthRatePct: Number(e.target.value) || 0 })}
              />
            </div>
            <div className="dcf-field">
              <label>อัตราคิดลด (Discount Rate %)</label>
              <input
                type="number"
                step={0.5}
                min={4}
                max={25}
                value={params.discountRatePct}
                onChange={(e) => onUpdateParams({ discountRatePct: Number(e.target.value) || 10 })}
              />
            </div>
            <div className="dcf-field">
              <label>ตัวคูณปลายทาง (Terminal Multiple x)</label>
              <input
                type="number"
                step={1}
                min={5}
                max={45}
                value={params.terminalMultiple}
                onChange={(e) => onUpdateParams({ terminalMultiple: Number(e.target.value) || 20 })}
              />
            </div>
            <div className="dcf-field">
              <label>ระยะเวลาคาดการณ์ (ปี)</label>
              <input
                type="number"
                step={1}
                min={3}
                max={10}
                value={params.forecastYears}
                onChange={(e) => onUpdateParams({ forecastYears: Number(e.target.value) || 5 })}
              />
            </div>
            <div>
              <button type="button" className="btn-paper" onClick={onResetDcf}>
                <RotateCcw size={13} /> รีเซ็ตค่าอัตโนมัติ
              </button>
            </div>
          </div>
        )}

        {/* Row 4: Section Jump Navigation */}
        <nav className="jump-nav" aria-label="ข้ามไปยังสไลด์ต่างๆ">
          {SLIDE_SECTIONS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className={`jump-pill ${activeSlideIndex === idx ? 'active' : ''}`}
              onClick={() => onJumpToSlide(idx)}
            >
              <span className="mono">{s.num}</span> {s.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
};
