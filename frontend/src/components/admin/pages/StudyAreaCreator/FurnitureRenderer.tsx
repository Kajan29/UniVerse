import { TableType } from './types';

interface FurnitureRendererProps {
  type: TableType;
  hasPlug: boolean;
  tableNumber: number;
  length?: number;
  width?: number;
  isGhost?: boolean;
  scale?: number;
}

// ─── Chair geometry (top-down profile) ────────────────────────────────────────
const CHAIR_W      = 22;  // chair width
const CHAIR_BACK_H = 5;   // backrest bar height
const CHAIR_POST_H = 4;   // back-leg posts height
const CHAIR_SEAT_H = 10;  // seat cushion height
const CHAIR_H      = CHAIR_BACK_H + CHAIR_POST_H + CHAIR_SEAT_H; // 19

// ─── Color themes per table type (capacity-coded) ─────────────────────────────
const THEME = {
  'one-side-2chair': {
    tableFill0: '#f0f9ff', tableFill1: '#bae6fd',
    tableBorder: '#0284c7', tableNum: '#0369a1',
    chairBack: '#0369a1', chairSeat0: '#e0f2fe', chairSeat1: '#38bdf8',
    chairStroke: '#0284c7', chairPost: '#0284c7', seatNum: '#0c4a6e',
  },
  'double-side-2chair': {
    tableFill0: '#faf5ff', tableFill1: '#ddd6fe',
    tableBorder: '#7c3aed', tableNum: '#6d28d9',
    chairBack: '#6d28d9', chairSeat0: '#ede9fe', chairSeat1: '#a78bfa',
    chairStroke: '#7c3aed', chairPost: '#7c3aed', seatNum: '#2e1065',
  },
  'double-side-3chair': {
    tableFill0: '#f0fdf4', tableFill1: '#bbf7d0',
    tableBorder: '#059669', tableNum: '#047857',
    chairBack: '#047857', chairSeat0: '#d1fae5', chairSeat1: '#34d399',
    chairStroke: '#059669', chairPost: '#059669', seatNum: '#064e3b',
  },
} as const;

// ─── Per-type layout configs ───────────────────────────────────────────────────
interface ChairPos { x: number; y: number; rot: number; }
interface TypeConfig {
  w: number; h: number;
  tX: number; tY: number; tW: number; tH: number;
  chairs: ChairPos[];
}

const CONFIGS: Record<TableType, TypeConfig> = {
  'one-side-2chair': {
    w: 90, h: 60,
    tX: 8, tY: 24, tW: 74, tH: 22,
    chairs: [
      { x: 15, y: 3, rot: 0 },
      { x: 53, y: 3, rot: 0 },
    ],
  },
  'double-side-2chair': {
    w: 90, h: 80,
    tX: 8, tY: 26, tW: 74, tH: 24,
    chairs: [
      { x: 15, y: 4,  rot: 0   },
      { x: 53, y: 4,  rot: 0   },
      { x: 15, y: 53, rot: 180 },
      { x: 53, y: 53, rot: 180 },
    ],
  },
  'double-side-3chair': {
    w: 120, h: 80,
    tX: 8, tY: 26, tW: 104, tH: 24,
    chairs: [
      { x: 13, y: 4,  rot: 0   },
      { x: 49, y: 4,  rot: 0   },
      { x: 85, y: 4,  rot: 0   },
      { x: 13, y: 53, rot: 180 },
      { x: 49, y: 53, rot: 180 },
      { x: 85, y: 53, rot: 180 },
    ],
  },
};

/** Professional top-down floor-plan furniture renderer for booking */
export const FurnitureRenderer = ({
  type,
  hasPlug,
  tableNumber,
  length,
  width,
  isGhost = false,
  scale = 1,
}: FurnitureRendererProps) => {
  const opacity = isGhost ? 0.45 : 1;
  const theme   = THEME[type];
  const cfg     = CONFIGS[type];

  const rL = length ?? cfg.w;
  const rH = width  ?? cfg.h;
  const lS = rL / cfg.w;
  const wS = rH / cfg.h;

  const tblGradId  = `tg-${type}-${tableNumber}`;
  const seatGradId = `sg-${type}-${tableNumber}`;
  const shadowId   = `ds-${tableNumber}`;
  const tableMidY  = cfg.tY + cfg.tH / 2;
  const tableMidX  = cfg.tX + cfg.tW / 2;

  return (
    <svg
      width={rL * scale}
      height={rH * scale}
      viewBox={`0 0 ${cfg.w} ${cfg.h}`}
      style={{ opacity, display: 'block' }}
    >
      <defs>
        <linearGradient id={tblGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   stopColor={theme.tableFill0} />
          <stop offset="100%" stopColor={theme.tableFill1} />
        </linearGradient>
        <linearGradient id={seatGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"   stopColor={theme.chairSeat0} />
          <stop offset="100%" stopColor={theme.chairSeat1} />
        </linearGradient>
        <filter id={shadowId} x="-12%" y="-12%" width="135%" height="145%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.8" floodColor="#00000028" />
        </filter>
      </defs>

      <g transform={`scale(${lS} ${wS})`}>
        {/* ── TABLE ── */}
        <rect
          x={cfg.tX} y={cfg.tY} width={cfg.tW} height={cfg.tH}
          rx={7}
          fill={`url(#${tblGradId})`}
          stroke={theme.tableBorder}
          strokeWidth={1.8}
          filter={`url(#${shadowId})`}
        />
        {/* Inner edge glow */}
        <rect
          x={cfg.tX + 1} y={cfg.tY + 1} width={cfg.tW - 2} height={cfg.tH - 2}
          rx={6}
          fill="none" stroke="#ffffff" strokeWidth={0.9} opacity={0.6}
        />
        {/* Surface sheen */}
        <rect
          x={cfg.tX + 5} y={cfg.tY + 4} width={cfg.tW - 28} height={3}
          rx={1.5} fill="#ffffff" opacity={0.7}
        />

        {/* Table number pill */}
        <rect
          x={tableMidX - (hasPlug ? 18 : 12)} y={tableMidY - 5.5}
          width={hasPlug ? 22 : 24} height={11}
          rx={5.5} fill={theme.tableNum}
        />
        <text
          x={tableMidX - (hasPlug ? 7 : 0)} y={tableMidY}
          textAnchor="middle" dominantBaseline="middle"
          fill="white" fontSize={7} fontWeight="700"
          fontFamily="Inter, system-ui, sans-serif"
        >
          T{tableNumber}
        </text>

        {/* Plug badge — amber lightning bolt */}
        {hasPlug && (
          <g>
            <circle
              cx={tableMidX + 11} cy={tableMidY}
              r={5.2} fill="#fbbf24" stroke="#f59e0b" strokeWidth={0.9}
            />
            {/* Bolt polyline */}
            <polyline
              points={`
                ${tableMidX + 12.4},${tableMidY - 3.2}
                ${tableMidX + 9.8},${tableMidY + 0.5}
                ${tableMidX + 11.5},${tableMidY + 0.5}
                ${tableMidX + 9.6},${tableMidY + 3.2}
              `}
              fill="none" stroke="#78350f" strokeWidth={1.2}
              strokeLinejoin="round" strokeLinecap="round"
            />
          </g>
        )}

        {/* ── CHAIRS ── */}
        {cfg.chairs.map((chair, i) => (
          <g key={i} transform={`translate(${chair.x},${chair.y}) rotate(${chair.rot},${CHAIR_W / 2},${CHAIR_H / 2})`}>
            {/* Chair shadow */}
            <ellipse
              cx={CHAIR_W / 2} cy={CHAIR_H + 1.5}
              rx={CHAIR_W / 2.4} ry={1.8}
              fill="#000000" opacity={0.13}
            />

            {/* Backrest bar */}
            <rect
              x={0} y={0} width={CHAIR_W} height={CHAIR_BACK_H}
              rx={3}
              fill={theme.chairBack}
              stroke={theme.chairStroke} strokeWidth={0.7}
            />
            {/* Backrest shine */}
            <rect
              x={2} y={1} width={CHAIR_W - 10} height={1.5}
              rx={0.75} fill="#ffffff" opacity={0.35}
            />

            {/* Back support posts */}
            <rect
              x={3} y={CHAIR_BACK_H}
              width={2.5} height={CHAIR_POST_H}
              rx={0.5}
              fill={theme.chairPost} opacity={0.65}
            />
            <rect
              x={CHAIR_W - 5.5} y={CHAIR_BACK_H}
              width={2.5} height={CHAIR_POST_H}
              rx={0.5}
              fill={theme.chairPost} opacity={0.65}
            />

            {/* Seat cushion */}
            <rect
              x={0} y={CHAIR_BACK_H + CHAIR_POST_H}
              width={CHAIR_W} height={CHAIR_SEAT_H}
              rx={3}
              fill={`url(#${seatGradId})`}
              stroke={theme.chairStroke} strokeWidth={0.7}
            />
            {/* Cushion highlight */}
            <rect
              x={3} y={CHAIR_BACK_H + CHAIR_POST_H + 2}
              width={CHAIR_W - 6} height={CHAIR_SEAT_H - 5}
              rx={2} fill="#ffffff" opacity={0.32}
            />

            {/* Seat number */}
            <text
              x={CHAIR_W / 2}
              y={CHAIR_BACK_H + CHAIR_POST_H + CHAIR_SEAT_H / 2 + 0.5}
              textAnchor="middle" dominantBaseline="middle"
              fill={theme.seatNum}
              fontSize={5.5} fontWeight="700"
              fontFamily="Inter, system-ui, sans-serif"
            >
              {i + 1}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
};

/** Get the bounding size for a furniture type */
export const getFurnitureSize = (type: TableType, length?: number, width?: number): { w: number; h: number } => {
  if (typeof length === 'number' && typeof width === 'number') {
    return { w: length, h: width };
  }

  switch (type) {
    case 'one-side-2chair': return { w: 90, h: 60 };
    case 'double-side-2chair': return { w: 90, h: 80 };
    case 'double-side-3chair': return { w: 120, h: 80 };
  }
};
