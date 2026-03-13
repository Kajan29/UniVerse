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

const CHAIR_W = 18;
const CHAIR_H = 16;
const CHAIR_R = 3;
const TBL_H = 14;

/** Pure SVG-based 2D furniture renderer */
export const FurnitureRenderer = ({
  type,
  hasPlug,
  tableNumber,
  length,
  width,
  isGhost = false,
  scale = 1,
}: FurnitureRendererProps) => {
  const opacity = isGhost ? 0.5 : 1;

  // Dimensions vary per type
  const configs: Record<TableType, { w: number; h: number; chairs: { x: number; y: number; rot: number }[] }> = {
    'one-side-2chair': {
      w: 90,
      h: 60,
      chairs: [
        { x: 16, y: 4, rot: 0 },
        { x: 56, y: 4, rot: 0 },
      ],
    },
    'double-side-2chair': {
      w: 90,
      h: 80,
      chairs: [
        { x: 16, y: 4, rot: 0 },
        { x: 56, y: 4, rot: 0 },
        { x: 16, y: 60, rot: 180 },
        { x: 56, y: 60, rot: 180 },
      ],
    },
    'double-side-3chair': {
      w: 120,
      h: 80,
      chairs: [
        { x: 8, y: 4, rot: 0 },
        { x: 42, y: 4, rot: 0 },
        { x: 76, y: 4, rot: 0 },
        { x: 8, y: 60, rot: 180 },
        { x: 42, y: 60, rot: 180 },
        { x: 76, y: 60, rot: 180 },
      ],
    },
  };

  const cfg = configs[type];
  const renderLength = length ?? cfg.w;
  const renderWidth = width ?? cfg.h;
  const lengthScale = renderLength / cfg.w;
  const widthScale = renderWidth / cfg.h;

  const tableY = type === 'one-side-2chair' ? 28 : 33;
  const tableW = cfg.w - 16;
  const tableGradientId = `table-gradient-${type}-${hasPlug ? 'plug' : 'plain'}-${tableNumber}`;
  const chairGradientId = `chair-gradient-${type}-${tableNumber}`;

  return (
    <svg
      width={renderLength * scale}
      height={renderWidth * scale}
      viewBox={`0 0 ${cfg.w} ${cfg.h}`}
      style={{ opacity, display: 'block' }}
    >
      <defs>
        <linearGradient id={tableGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={hasPlug ? '#4338ca' : '#334155'} />
          <stop offset="100%" stopColor={hasPlug ? '#8b5cf6' : '#0f172a'} />
        </linearGradient>
        <linearGradient id={chairGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>

      <g transform={`scale(${lengthScale} ${widthScale})`}>
      <ellipse cx={cfg.w / 2} cy={tableY + TBL_H + 14} rx={tableW / 2.15} ry={8} fill="#020617" opacity={0.25} />

      {/* Table body */}
      <rect
        x={8}
        y={tableY}
        width={tableW}
        height={TBL_H}
        rx={5}
        fill={`url(#${tableGradientId})`}
        stroke={hasPlug ? '#c4b5fd' : '#94a3b8'}
        strokeWidth={1.5}
      />
      <rect
        x={12}
        y={tableY + 3}
        width={tableW - 8}
        height={3}
        rx={1.5}
        fill="#ffffff"
        opacity={0.18}
      />
      {/* Plug indicator */}
      {hasPlug && (
        <>
          <circle cx={cfg.w / 2} cy={tableY + TBL_H / 2} r={3.5} fill="#fbbf24" stroke="#f59e0b" strokeWidth={1} />
          <line x1={cfg.w / 2 - 1.5} y1={tableY + TBL_H / 2 - 1} x2={cfg.w / 2 + 1.5} y2={tableY + TBL_H / 2 - 1} stroke="#92400e" strokeWidth={0.8} />
          <line x1={cfg.w / 2 - 1.5} y1={tableY + TBL_H / 2 + 1} x2={cfg.w / 2 + 1.5} y2={tableY + TBL_H / 2 + 1} stroke="#92400e" strokeWidth={0.8} />
        </>
      )}

      {/* Table number label */}
      <text
        x={cfg.w / 2}
        y={tableY + TBL_H / 2 + (hasPlug ? -5 : 1)}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="white"
        fontSize={hasPlug ? 6 : 8}
        fontWeight="bold"
        fontFamily="Inter, system-ui, sans-serif"
      >
        T{tableNumber}
      </text>

      {/* Chairs */}
      {cfg.chairs.map((chair, i) => {
        const chairNum = i + 1;
        return (
          <g key={i} transform={`translate(${chair.x}, ${chair.y}) rotate(${chair.rot}, ${CHAIR_W / 2}, ${CHAIR_H / 2})`}>
            {/* Chair seat */}
            <rect
              x={0}
              y={2}
              width={CHAIR_W}
              height={CHAIR_H - 4}
              rx={CHAIR_R}
              fill={`url(#${chairGradientId})`}
              stroke="#2563eb"
              strokeWidth={1}
            />
            {/* Chair back */}
            <rect
              x={1}
              y={0}
              width={CHAIR_W - 2}
              height={4}
              rx={2}
              fill="#1e3a8a"
              stroke="#1e40af"
              strokeWidth={0.8}
            />
            {/* Chair number */}
            <text
              x={CHAIR_W / 2}
              y={CHAIR_H / 2 + 1}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="white"
              fontSize={6}
              fontWeight="600"
              fontFamily="Inter, system-ui, sans-serif"
            >
              {chairNum}
            </text>
          </g>
        );
      })}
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
