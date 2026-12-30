import React from 'react';
import { AnnualFinancial, PricePoint } from '../../types/stock';
import { clamp, formatPrice, formatUsdCompact } from '../../utils/format';

export const PriceHistoryChart: React.FC<{
  points: PricePoint[];
  high52w: number;
  currentPrice: number;
}> = ({ points, high52w, currentPrice }) => {
  const width = 680;
  const height = 210;
  const padL = 22;
  const padR = 24;
  const padT = 32;
  const padB = 38;

  const data =
    points.length >= 2
      ? points
      : [
          { date: 'Start', close: high52w },
          { date: 'Now', close: currentPrice },
        ];

  const closes = data.map((p) => p.close);
  const maxVal = Math.max(high52w, ...closes) * 1.04;
  const minVal = Math.min(...closes) * 0.92;
  const span = Math.max(maxVal - minVal, 1);

  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xAt = (i: number) => padL + (i / Math.max(data.length - 1, 1)) * plotW;
  const yAt = (v: number) => padT + ((maxVal - v) / span) * plotH;

  const pathD = data
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(pt.close).toFixed(1)}`)
    .join(' ');

  const areaD = `${pathD} L ${xAt(data.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${padL} ${(
    padT + plotH
  ).toFixed(1)} Z`;

  const highY = yAt(high52w);
  const lastX = xAt(data.length - 1);
  const lastY = yAt(data[data.length - 1].close);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      aria-label="กราฟราคาหุ้นย้อนหลัง 52 สัปดาห์"
    >
      <defs>
        <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c2781f" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#c2781f" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* Axes */}
      <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#2c2520" strokeWidth="1.6" />
      <line
        x1={padL}
        y1={padT + plotH}
        x2={width - padR}
        y2={padT + plotH}
        stroke="#2c2520"
        strokeWidth="1.6"
      />

      {/* 52W High dashed line */}
      <line
        x1={padL}
        y1={highY}
        x2={width - padR}
        y2={highY}
        stroke="#84786b"
        strokeDasharray="5 5"
        strokeWidth="1.2"
      />
      <text
        x={padL + 8}
        y={Math.max(18, highY - 7)}
        fill="#5c5248"
        fontSize="12"
        fontFamily="IBM Plex Mono, monospace"
        fontWeight="600"
      >
        52W HIGH {formatPrice(high52w)}
      </text>

      {/* Area & Line */}
      <path d={areaD} fill="url(#priceFill)" />
      <path
        d={pathD}
        fill="none"
        stroke="#1f1b18"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Latest point dot */}
      <circle cx={lastX} cy={lastY} r="5.5" fill="#b8412b" stroke="#fffdf9" strokeWidth="2" />

      {/* Latest price pill */}
      <g transform={`translate(${Math.min(width - 155, Math.max(padL + 10, lastX - 115))}, ${padT + plotH + 9})`}>
        <rect
          x="0"
          y="0"
          width="142"
          height="24"
          rx="3"
          fill="#f3e7c9"
          stroke="#c2781f"
          strokeWidth="1.3"
        />
        <text
          x="71"
          y="16"
          textAnchor="middle"
          fill="#99570c"
          fontSize="12"
          fontFamily="IBM Plex Sans Thai, sans-serif"
          fontWeight="700"
        >
          ล่าสุด {formatPrice(currentPrice)}
        </text>
      </g>

      {/* Start date */}
      <text
        x={padL + 4}
        y={padT + plotH + 22}
        fill="#84786b"
        fontSize="11"
        fontFamily="IBM Plex Mono, monospace"
      >
        {data[0]?.date}
      </text>
    </svg>
  );
};

export const CastleMoatSvg: React.FC<{ strong: boolean }> = ({ strong }) => (
  <svg
    viewBox="0 0 340 165"
    style={{ width: '100%', maxWidth: '300px', height: 'auto', display: 'block' }}
    aria-label="ภาพประกอบปราสาทธุรกิจและคูเมือง"
  >
    {/* Moat water */}
    <ellipse
      cx="170"
      cy="132"
      rx="148"
      ry="22"
      fill={strong ? '#cde3ef' : '#ebe3d5'}
      stroke="#2c2520"
      strokeWidth="1.6"
      strokeDasharray="6 3"
    />
    <path
      d="M 48 134 Q 95 126 142 134 T 236 134 T 295 133"
      fill="none"
      stroke={strong ? '#4e89ab' : '#9c8e7c'}
      strokeWidth="1.4"
    />
    {/* Island ground */}
    <ellipse cx="170" cy="126" rx="108" ry="15" fill="#e5d7be" stroke="#2c2520" strokeWidth="1.5" />

    {/* Left Tower */}
    <rect x="82" y="54" width="38" height="70" fill="#f7f1e3" stroke="#2c2520" strokeWidth="1.8" />
    <path
      d="M 78 54 L 78 44 L 88 44 L 88 50 L 96 50 L 96 44 L 106 44 L 106 50 L 114 50 L 114 44 L 124 44 L 124 54 Z"
      fill="#e8decb"
      stroke="#2c2520"
      strokeWidth="1.6"
    />
    <rect x="96" y="72" width="10" height="16" rx="5" fill="#2c2520" />

    {/* Right Tower */}
    <rect x="220" y="54" width="38" height="70" fill="#f7f1e3" stroke="#2c2520" strokeWidth="1.8" />
    <path
      d="M 216 54 L 216 44 L 226 44 L 226 50 L 234 50 L 234 44 L 244 44 L 244 50 L 252 50 L 252 44 L 262 44 L 262 54 Z"
      fill="#e8decb"
      stroke="#2c2520"
      strokeWidth="1.6"
    />
    <rect x="234" y="72" width="10" height="16" rx="5" fill="#2c2520" />

    {/* Center Keep */}
    <rect x="120" y="66" width="100" height="58" fill="#fbf7ee" stroke="#2c2520" strokeWidth="1.8" />
    <rect x="144" y="34" width="52" height="34" fill="#f2ead9" stroke="#2c2520" strokeWidth="1.8" />
    {/* Center Keep Battlements */}
    <path
      d="M 140 34 L 140 24 L 152 24 L 152 30 L 164 30 L 164 24 L 176 24 L 176 30 L 188 30 L 188 24 L 200 24 L 200 34 Z"
      fill="#e8decb"
      stroke="#2c2520"
      strokeWidth="1.6"
    />
    {/* Flag */}
    <line x1="170" y1="24" x2="170" y2="8" stroke="#2c2520" strokeWidth="1.8" />
    <polygon
      points="170,8 192,13 170,18"
      fill={strong ? '#2c6b47' : '#c2781f'}
      stroke="#2c2520"
      strokeWidth="1.2"
    />
    {/* Gate Arch */}
    <path
      d="M 154 124 L 154 96 A 16 16 0 0 1 186 96 L 186 124 Z"
      fill="#5c5248"
      stroke="#2c2520"
      strokeWidth="1.8"
    />
    {/* Stone brick accent lines */}
    <line x1="126" y1="84" x2="144" y2="84" stroke="#b5a894" strokeWidth="1.2" />
    <line x1="196" y1="84" x2="214" y2="84" stroke="#b5a894" strokeWidth="1.2" />
    <line x1="88" y1="102" x2="112" y2="102" stroke="#b5a894" strokeWidth="1.2" />
    <line x1="226" y1="102" x2="250" y2="102" stroke="#b5a894" strokeWidth="1.2" />
  </svg>
);

export const RevenueNetIncomeChart: React.FC<{
  annual: AnnualFinancial[];
  revCagr: number | null;
  niCagr: number | null;
}> = ({ annual, revCagr, niCagr }) => {
  if (annual.length === 0) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: '#84786b', fontSize: '13px' }}>
        ไม่มีข้อมูลงบการเงินรายปีย้อนหลังสำหรับหุ้นนี้
      </div>
    );
  }

  const width = 680;
  const height = 250;
  const padL = 28;
  const padR = 24;
  const padT = 46;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(
    ...annual.map((a) => Math.max(a.revenue, Math.max(0, a.netIncome))),
    1
  );

  const slotW = plotW / annual.length;
  const barW = Math.min(44, slotW * 0.3);
  const gap = 8;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      aria-label="กราฟแท่งรายได้และกำไรสุทธิย้อนหลัง"
    >
      <defs>
        <pattern
          id="hatchBlue"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="7" height="7" fill="#eef3f7" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="#294c6f" strokeWidth="2" />
        </pattern>
        <pattern
          id="hatchGreen"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="7" height="7" fill="#eaf3ed" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="#2c6b47" strokeWidth="2" />
        </pattern>
        <pattern
          id="hatchRed"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="7" height="7" fill="#f9eae6" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="#b8412b" strokeWidth="2" />
        </pattern>
      </defs>

      {/* Legend */}
      <g transform={`translate(${padL}, 12)`}>
        <rect x="0" y="0" width="14" height="14" fill="url(#hatchBlue)" stroke="#294c6f" strokeWidth="1.5" />
        <text x="20" y="12" fontSize="13" fontWeight="700" fill="#1f1b18" fontFamily="IBM Plex Sans Thai, sans-serif">
          รายได้ {revCagr !== null ? `CAGR ${revCagr >= 0 ? '+' : ''}${revCagr.toFixed(1)}%` : ''}
        </text>

        <rect x="230" y="0" width="14" height="14" fill="url(#hatchGreen)" stroke="#2c6b47" strokeWidth="1.5" />
        <text x="250" y="12" fontSize="13" fontWeight="700" fill="#1f1b18" fontFamily="IBM Plex Sans Thai, sans-serif">
          กำไรสุทธิ {niCagr !== null ? `CAGR ${niCagr >= 0 ? '+' : ''}${niCagr.toFixed(1)}%` : ''}
        </text>
      </g>

      {/* Axes */}
      <line x1={padL} y1={padT - 6} x2={padL} y2={padT + plotH} stroke="#2c2520" strokeWidth="1.8" />
      <line
        x1={padL}
        y1={padT + plotH}
        x2={width - padR}
        y2={padT + plotH}
        stroke="#2c2520"
        strokeWidth="1.8"
      />

      {annual.map((item, idx) => {
        const cx = padL + slotW * idx + slotW / 2;
        const revH = Math.max(4, (Math.max(0, item.revenue) / maxVal) * (plotH - 20));
        const niPositive = item.netIncome >= 0;
        const niH = Math.max(4, (Math.min(Math.abs(item.netIncome), maxVal) / maxVal) * (plotH - 20));

        const revX = cx - barW - gap / 2;
        const revY = padT + plotH - revH;
        const niX = cx + gap / 2;
        const niY = padT + plotH - niH;

        return (
          <g key={item.year}>
            {/* Revenue bar */}
            <rect
              x={revX}
              y={revY}
              width={barW}
              height={revH}
              fill="url(#hatchBlue)"
              stroke="#294c6f"
              strokeWidth="1.8"
            />
            <text
              x={revX + barW / 2}
              y={revY - 6}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fill="#294c6f"
              fontFamily="IBM Plex Mono, monospace"
            >
              {formatUsdCompact(item.revenue)}
            </text>

            {/* Net Income bar */}
            <rect
              x={niX}
              y={niY}
              width={barW}
              height={niH}
              fill={niPositive ? 'url(#hatchGreen)' : 'url(#hatchRed)'}
              stroke={niPositive ? '#2c6b47' : '#b8412b'}
              strokeWidth="1.8"
            />
            <text
              x={niX + barW / 2}
              y={niY - 6}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fill={niPositive ? '#2c6b47' : '#b8412b'}
              fontFamily="IBM Plex Mono, monospace"
            >
              {formatUsdCompact(item.netIncome)}
            </text>

            {/* Year label */}
            <text
              x={cx}
              y={padT + plotH + 22}
              textAnchor="middle"
              fontSize="13.5"
              fontWeight="700"
              fill="#1f1b18"
              fontFamily="IBM Plex Mono, monospace"
            >
              {item.year}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const BalanceScaleSvg: React.FC<{
  dcfPrice: number | null;
  marketPrice: number;
}> = ({ dcfPrice, marketPrice }) => {
  // Negative angle => left side (DCF) drops heavier (undervalued, like video!)
  // Positive angle => right side (Market Price) drops heavier (overvalued!)
  let angle = 0;
  if (dcfPrice !== null && dcfPrice > 0 && marketPrice > 0) {
    const ratioDiff = (marketPrice - dcfPrice) / Math.max(dcfPrice, marketPrice);
    angle = clamp(ratioDiff * 24, -12, 12);
  }

  const rad = (angle * Math.PI) / 180;
  const pivotX = 270;
  const pivotY = 48;
  const armLen = 135;

  const leftHookX = pivotX - Math.cos(rad) * armLen;
  const leftHookY = pivotY - Math.sin(rad) * armLen;
  const rightHookX = pivotX + Math.cos(rad) * armLen;
  const rightHookY = pivotY + Math.sin(rad) * armLen;

  const panDrop = 62;

  return (
    <svg
      viewBox="0 0 540 235"
      style={{ width: '100%', maxWidth: '520px', height: 'auto', display: 'block', margin: '0 auto' }}
      aria-label="ตาชั่งเทียบมูลค่าจริง DCF กับราคาตลาด"
    >
      {/* Stand pillar & base */}
      <line x1={pivotX} y1={pivotY} x2={pivotX} y2={208} stroke="#1f1b18" strokeWidth="3.2" />
      <line x1={185} y1={208} x2={355} y2={208} stroke="#1f1b18" strokeWidth="4" strokeLinecap="round" />
      <path d={`M ${pivotX - 24} 208 L ${pivotX} 188 L ${pivotX + 24} 208 Z`} fill="#e8decb" stroke="#1f1b18" strokeWidth="1.8" />

      {/* Balance beam */}
      <line
        x1={leftHookX}
        y1={leftHookY}
        x2={rightHookX}
        y2={rightHookY}
        stroke="#1f1b18"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx={pivotX} cy={pivotY} r="6" fill="#f3e7c9" stroke="#1f1b18" strokeWidth="2.4" />

      {/* Left Pan: Intrinsic Value (DCF) */}
      <g>
        <line x1={leftHookX} y1={leftHookY} x2={leftHookX - 58} y2={leftHookY + panDrop} stroke="#5c5248" strokeWidth="1.5" />
        <line x1={leftHookX} y1={leftHookY} x2={leftHookX + 58} y2={leftHookY + panDrop} stroke="#5c5248" strokeWidth="1.5" />
        <rect
          x={leftHookX - 74}
          y={leftHookY + panDrop - 6}
          width="148"
          height="62"
          rx="4"
          fill="#eaf3ed"
          stroke="#2c6b47"
          strokeWidth="2"
        />
        <text
          x={leftHookX}
          y={leftHookY + panDrop + 16}
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="700"
          fill="#2c6b47"
          fontFamily="IBM Plex Sans Thai, sans-serif"
        >
          มูลค่าจริง DCF
        </text>
        <text
          x={leftHookX}
          y={leftHookY + panDrop + 43}
          textAnchor="middle"
          fontSize="22"
          fontWeight="700"
          fill="#1f1b18"
          fontFamily="IBM Plex Mono, monospace"
        >
          {formatPrice(dcfPrice)}
        </text>
      </g>

      {/* Right Pan: Market Price */}
      <g>
        <line x1={rightHookX} y1={rightHookY} x2={rightHookX - 58} y2={rightHookY + panDrop} stroke="#5c5248" strokeWidth="1.5" />
        <line x1={rightHookX} y1={rightHookY} x2={rightHookX + 58} y2={rightHookY + panDrop} stroke="#5c5248" strokeWidth="1.5" />
        <rect
          x={rightHookX - 74}
          y={rightHookY + panDrop - 6}
          width="148"
          height="62"
          rx="4"
          fill="#fffdf9"
          stroke="#2c2520"
          strokeWidth="2"
        />
        <text
          x={rightHookX}
          y={rightHookY + panDrop + 16}
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="700"
          fill="#5c5248"
          fontFamily="IBM Plex Sans Thai, sans-serif"
        >
          ราคาตลาดวันนี้
        </text>
        <text
          x={rightHookX}
          y={rightHookY + panDrop + 43}
          textAnchor="middle"
          fontSize="22"
          fontWeight="700"
          fill="#1f1b18"
          fontFamily="IBM Plex Mono, monospace"
        >
          {formatPrice(marketPrice)}
        </text>
      </g>
    </svg>
  );
};

export const PriceMapSvg: React.FC<{
  marketPrice: number;
  dcfPrice: number | null;
  safePrice: number | null;
  deepSupportPrice: number | null;
  mosPct: number;
  deepMosPct: number;
}> = ({ marketPrice, dcfPrice, safePrice, deepSupportPrice, mosPct, deepMosPct }) => {
  if (dcfPrice === null || safePrice === null || deepSupportPrice === null) {
    return (
      <div style={{ textAlign: 'center', fontSize: '13px', color: '#84786b', padding: '12px 0' }}>
        ไม่สามารถสร้างแผนที่โซนปลอดภัยได้ เนื่องจากมูลค่า DCF ไม่เป็นบวก
      </div>
    );
  }

  const width = 640;
  const height = 132;
  const padX = 52;
  const lineY = 64;
  const lineW = width - padX * 2;

  const vals = [deepSupportPrice, safePrice, marketPrice, dcfPrice];
  const minVal = Math.min(...vals) * 0.88;
  const maxVal = Math.max(...vals) * 1.08;
  const span = Math.max(maxVal - minVal, 1);

  const pos = (v: number) => padX + clamp((v - minVal) / span, 0, 1) * lineW;

  const deepX = pos(deepSupportPrice);
  const safeX = pos(safePrice);
  const mktX = pos(marketPrice);
  const dcfX = pos(dcfPrice);
  const safeMidX = (deepX + safeX) / 2;

  const inSafeZone = marketPrice <= safePrice;

  // Prevent label collision between Safe Zone and DCF when they are close horizontally
  const dcfNearSafe = Math.abs(dcfX - safeMidX) < 165;
  const dcfNearMkt = Math.abs(dcfX - mktX) < 135;
  // Prefer putting DCF pill above the line if far from Market pill; otherwise put DCF on a lower staggered row
  const dcfAbove = dcfNearSafe && !dcfNearMkt;
  const dcfLabelX = clamp(dcfX, 68, width - 68);
  const safeLabelX = clamp(safeMidX, 98, width - 98);
  const mktLabelX = clamp(mktX, 72, width - 72);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      aria-label="แผนที่ราคาเทียบโซนปลอดภัย"
    >
      {/* Main number line */}
      <line x1={padX} y1={lineY} x2={width - padX} y2={lineY} stroke="#2c2520" strokeWidth="2.4" />

      {/* Safe Zone shaded band */}
      <rect
        x={Math.min(deepX, safeX)}
        y={lineY - 9}
        width={Math.max(Math.abs(safeX - deepX), 14)}
        height="18"
        rx="3"
        fill="rgba(44, 107, 71, 0.25)"
        stroke="#2c6b47"
        strokeWidth="1.6"
      />

      {/* Safe Zone label below */}
      <text
        x={safeLabelX}
        y={lineY + 28}
        textAnchor="middle"
        fontSize="11.5"
        fontWeight="700"
        fill="#2c6b47"
        fontFamily="IBM Plex Sans Thai, sans-serif"
      >
        โซนปลอดภัย (MoS {mosPct}–{deepMosPct}%)
      </text>
      <text
        x={safeLabelX}
        y={lineY + 44}
        textAnchor="middle"
        fontSize="11.5"
        fontWeight="700"
        fill="#1f1b18"
        fontFamily="IBM Plex Mono, monospace"
      >
        {formatPrice(deepSupportPrice)} – {formatPrice(safePrice)}
      </text>

      {/* DCF Marker */}
      <circle cx={dcfX} cy={lineY} r="5.5" fill="#1f1b18" stroke="#fffdf9" strokeWidth="1.8" />
      {dcfAbove ? (
        <g>
          <line x1={dcfX} y1={lineY - 22} x2={dcfX} y2={lineY - 6} stroke="#1f1b18" strokeWidth="1.8" />
          <rect
            x={clamp(dcfX - 58, 12, width - 128)}
            y={12}
            width="116"
            height="24"
            rx="4"
            fill="#f4eee1"
            stroke="#1f1b18"
            strokeWidth="1.4"
          />
          <text
            x={clamp(dcfX, 70, width - 70)}
            y={28}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="700"
            fill="#1f1b18"
            fontFamily="IBM Plex Mono, monospace"
          >
            DCF {formatPrice(dcfPrice)}
          </text>
        </g>
      ) : (
        <g>
          {dcfNearSafe && (
            <line
              x1={dcfX}
              y1={lineY + 7}
              x2={dcfX}
              y2={lineY + 54}
              stroke="#84786b"
              strokeDasharray="3 3"
              strokeWidth="1.2"
            />
          )}
          <text
            x={dcfNearSafe ? Math.min(width - 68, Math.max(dcfLabelX + 80, safeLabelX + 125)) : dcfLabelX}
            y={dcfNearSafe ? lineY + 62 : lineY + 28}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="#1f1b18"
            fontFamily="IBM Plex Mono, monospace"
          >
            DCF {formatPrice(dcfPrice)}
          </text>
        </g>
      )}

      {/* Market Price Marker (above the line) */}
      <line x1={mktX} y1={lineY - 22} x2={mktX} y2={lineY - 7} stroke={inSafeZone ? '#2c6b47' : '#294c6f'} strokeWidth="2" />
      <circle
        cx={mktX}
        cy={lineY}
        r="7"
        fill={inSafeZone ? '#2c6b47' : '#294c6f'}
        stroke="#fffdf9"
        strokeWidth="2.2"
      />
      <rect
        x={clamp(mktLabelX - 60, 12, width - 132)}
        y={12}
        width="120"
        height="24"
        rx="4"
        fill={inSafeZone ? '#e7f0e9' : '#e7eef4'}
        stroke={inSafeZone ? '#2c6b47' : '#294c6f'}
        strokeWidth="1.5"
      />
      <text
        x={mktLabelX}
        y={28}
        textAnchor="middle"
        fontSize="12"
        fontWeight="700"
        fill={inSafeZone ? '#2c6b47' : '#294c6f'}
        fontFamily="IBM Plex Sans Thai, sans-serif"
      >
        ตลาด {formatPrice(marketPrice)}
      </text>
    </svg>
  );
};
