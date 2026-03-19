/**
 * RoomBookingCanvas – professional 2D SVG floor-plan for study-seat booking.
 *
 * Key design decisions:
 *  • Tables are drawn as plain rectangles (NO FurnitureRenderer, which would draw its own chairs).
 *  • Chairs are drawn from the `chairs` array (absolute room coordinates) as real top-down seat shapes.
 *  • This means chairs appear exactly ONCE — no duplication.
 *  • The SVG viewBox matches the room coordinate system; pan/scale is handled by the browser.
 *  • Entrance side arrow is shown on the correct wall.
 */

import { useEffect, useRef, useState, useMemo } from "react";
import type { StudyAreaChairAvailability, StudyAreaRoom } from "@/services/studyAreaBookingService";

// ─── Types ────────────────────────────────────────────────────────────────────

type ChairStatus = "available" | "booked" | "in-use";

export interface RoomBookingCanvasProps {
  room: StudyAreaRoom;
  /** Already-resolved availability list (includes x/y/rotation/status). */
  chairs: StudyAreaChairAvailability[];
  selectedChairId: string;
  onChairClick: (chair: StudyAreaChairAvailability) => void;
}

// ─── Colour palettes ─────────────────────────────────────────────────────────

const CHAIR_PALETTE: Record<ChairStatus, { back: string; stroke: string; seat: string }> = {
  available: { back: "#16a34a", stroke: "#15803d", seat: "#dcfce7" },
  booked:    { back: "#dc2626", stroke: "#b91c1c", seat: "#fee2e2" },
  "in-use":  { back: "#991b1b", stroke: "#7f1d1d", seat: "#fecaca" },
};

const TABLE_PALETTE: Record<string, { fill0: string; fill1: string; border: string; label: string }> = {
  "double-side-3chair": { fill0: "#f0fdf4", fill1: "#d1fae5", border: "#059669", label: "#065f46" },
  "double-side-2chair": { fill0: "#faf5ff", fill1: "#ede9fe", border: "#7c3aed", label: "#4c1d95" },
  "one-side-2chair":    { fill0: "#f0f9ff", fill1: "#e0f2fe", border: "#0284c7", label: "#0c4a6e" },
  default:              { fill0: "#f1f5f9", fill1: "#e2e8f0", border: "#94a3b8", label: "#334155" },
};

// ─── Component ───────────────────────────────────────────────────────────────

export const RoomBookingCanvas = ({
  room,
  chairs,
  selectedChairId,
  onChairClick,
}: RoomBookingCanvasProps) => {
  const wrapRef  = useRef<HTMLDivElement>(null);
  const [pxW, setPxW] = useState(680);
  const [hoveredId, setHoveredId] = useState<string>("");

  // Measure rendered container width for responsive height calculation.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const w = entries[0].contentRect.width;
      if (w > 0) setPxW(w);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // ── SVG viewBox ─────────────────────────────────────────────────────────────
  const PAD = Math.round(Math.max(room.width, room.height) * 0.08);
  const viewW = room.width  + PAD * 2;
  const viewH = room.height + PAD * 2;
  const aspectRatio = viewH / viewW;
  const svgHeight   = Math.min(Math.round(pxW * aspectRatio), 600);

  // ── Chair sizing (in room-unit coordinates) ──────────────────────────────────
  // Approximate: a chair is about 2.5% of room width wide.
  const CW      = Math.max(18, Math.min(room.width * 0.028, 34));
  const BACK_H  = CW * 0.30;
  const POST_H  = CW * 0.20;
  const SEAT_H  = CW * 0.72;
  const CH      = BACK_H + POST_H + SEAT_H;

  // ── Entrance indicator (in room units, offset by PAD) ────────────────────────
  const entranceSide = (room.entranceSide ?? "bottom").toLowerCase();
  let eX   = PAD + room.width  / 2;
  let eY   = PAD + room.height;
  let eRot = 0;   // 0 = pointing upward into room from bottom wall
  if (entranceSide === "top")    { eY = PAD;                        eRot = 180; }
  if (entranceSide === "left")   { eX = PAD;   eY = PAD + room.height / 2; eRot = 90; }
  if (entranceSide === "right")  { eX = PAD + room.width; eY = PAD + room.height / 2; eRot = -90; }

  // Arrow tip points INTO room; pointing up (north) before rotation.
  const arrowH = Math.max(PAD * 0.5, 18);
  const arrowW = arrowH * 0.8;

  // ── Hover tooltip ──────────────────────────────────────────────────────────
  const hoveredChair = useMemo(() => chairs.find((c) => c.chairId === hoveredId), [chairs, hoveredId]);

  // ── Stats strip ───────────────────────────────────────────────────────────
  const stats = useMemo(() => ({
    available: chairs.filter((c) => c.status === "available").length,
    booked:    chairs.filter((c) => c.status === "booked").length,
    inUse:     chairs.filter((c) => c.status === "in-use").length,
  }), [chairs]);

  const plugTableCount = useMemo(
    () => room.furniture.filter((item) => item.hasPlug).length,
    [room.furniture]
  );

  return (
    <div ref={wrapRef} className="w-full select-none">
      <svg
        width="100%"
        height={svgHeight}
        viewBox={`0 0 ${viewW} ${viewH}`}
        style={{ display: "block", overflow: "visible" }}
      >
        <defs>
          <filter id="rcb-shadow" x="-8%" y="-8%" width="116%" height="116%">
            <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#00000018" />
          </filter>

          {/* Grid dot pattern */}
          <pattern id="rcb-grid" x={PAD % 40} y={PAD % 40} width={40} height={40} patternUnits="userSpaceOnUse">
            <circle cx={2} cy={2} r={1.5} fill="#94a3b828" />
          </pattern>
        </defs>

        {/* ── Room floor ─────────────────────────────────────────────────────── */}
        <rect
          x={PAD} y={PAD} width={room.width} height={room.height}
          rx={10}
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeWidth={2}
          filter="url(#rcb-shadow)"
        />
        <rect
          x={PAD} y={PAD} width={room.width} height={room.height}
          rx={10}
          fill="url(#rcb-grid)"
        />

        {/* ── Tables (plain rect + label; NO chairs here) ──────────────────── */}
        {room.furniture.map((item) => {
          const key      = item.type.trim().toLowerCase();
          const pal      = TABLE_PALETTE[key] ?? TABLE_PALETTE.default;
          const gradId   = `rcb-tg-${item.id}`;
          const tX       = item.x + PAD;
          const tY       = item.y + PAD;
          const tL       = Math.max(item.length, 40);
          const tH       = Math.max(item.width,  20);
          const cx       = tX + tL / 2;
          const cy       = tY + tH / 2;
          const fontSize = Math.min(tH * 0.38, tL * 0.14, 13) ;
          const tLabel   = item.tableNumber > 0 ? `T${item.tableNumber}` : (item.label || "T");

          return (
            <g key={item.id} transform={`rotate(${item.rotation ?? 0}, ${cx}, ${cy})`}>
              <defs>
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%"   stopColor={pal.fill0} />
                  <stop offset="100%" stopColor={pal.fill1} />
                </linearGradient>
              </defs>

              {/* Table surface */}
              <rect
                x={tX} y={tY} width={tL} height={tH}
                rx={6}
                fill={`url(#${gradId})`}
                stroke={pal.border}
                strokeWidth={1.6}
              />

              {/* Inner highlight ring */}
              <rect
                x={tX + 1.5} y={tY + 1.5} width={tL - 3} height={tH - 3}
                rx={4.5}
                fill="none" stroke="white" strokeWidth={1} opacity={0.55}
              />

              {/* Surface sheen */}
              <rect
                x={tX + 5} y={tY + 3.5} width={tL * 0.45} height={3}
                rx={1.5} fill="white" opacity={0.55}
              />

              {/* Table label pill */}
              <rect
                x={cx - fontSize * 1.5} y={cy - fontSize * 0.78}
                width={fontSize * 3}    height={fontSize * 1.56}
                rx={fontSize * 0.55}
                fill={pal.label}
                opacity={0.92}
              />
              <text
                x={cx} y={cy}
                textAnchor="middle" dominantBaseline="middle"
                fill="white" fontSize={fontSize} fontWeight="700"
                fontFamily="Inter, system-ui, sans-serif"
              >
                {tLabel}
              </text>

              {/* Power plug badge */}
              {item.hasPlug && (
                <g>
                  {/* Make power-enabled tables clearly stand out */}
                  <rect
                    x={tX - 2.5}
                    y={tY - 2.5}
                    width={tL + 5}
                    height={tH + 5}
                    rx={7}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={1.6}
                    strokeDasharray="4 2"
                    opacity={0.95}
                  />
                  <circle
                    cx={tX + tL - 9} cy={tY + 9} r={7.5}
                    fill="#fbbf24" stroke="#f59e0b" strokeWidth={0.8}
                  />
                  <text
                    x={tX + tL - 9} y={tY + 9}
                    textAnchor="middle" dominantBaseline="middle"
                    fontSize={8} fill="#78350f" fontWeight="700"
                  >⚡</text>
                  <rect
                    x={cx - 14}
                    y={tY + tH - 10}
                    width={28}
                    height={9}
                    rx={4.5}
                    fill="#f59e0b"
                    opacity={0.96}
                  />
                  <text
                    x={cx}
                    y={tY + tH - 5.5}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={5.5}
                    fill="white"
                    fontWeight="700"
                    fontFamily="Inter, system-ui, sans-serif"
                  >POWER</text>
                </g>
              )}
            </g>
          );
        })}

        {/* ── Chairs (single render, no duplicates) ───────────────────────── */}
        {chairs.map((chair) => {
          const status      = (chair.status ?? "available") as ChairStatus;
          const pal         = CHAIR_PALETTE[status] ?? CHAIR_PALETTE.available;
          const isSelected  = selectedChairId === chair.chairId;
          const isHovered   = hoveredId        === chair.chairId;
          const isClickable = status === "available" || status === "booked" || status === "in-use";
          const cx          = chair.x + PAD;
          const cy          = chair.y + PAD;

          return (
            <g
              key={chair.chairId}
              transform={`translate(${cx},${cy}) rotate(${chair.rotation ?? 0})`}
              onClick={isClickable ? () => onChairClick(chair) : undefined}
              onMouseEnter={() => setHoveredId(chair.chairId)}
              onMouseLeave={() => setHoveredId("")}
              style={{ cursor: isClickable ? "pointer" : "default" }}
            >
              {/* Selection ring */}
              {isSelected && (
                <ellipse
                  cx={0} cy={0}
                  rx={CW * 0.8} ry={CH * 0.7}
                  fill="#6366f118"
                  stroke="#6366f1"
                  strokeWidth={1.6}
                  strokeDasharray="3 2"
                />
              )}

              {/* Hover ring */}
              {isHovered && !isSelected && (
                <ellipse
                  cx={0} cy={0}
                  rx={CW * 0.75} ry={CH * 0.65}
                  fill="none"
                  stroke="#64748b"
                  strokeWidth={1}
                  opacity={0.6}
                />
              )}

              <g transform={`translate(${-CW / 2},${-CH / 2})`}>
                {/* ── Backrest bar ── */}
                <rect
                  x={0} y={0} width={CW} height={BACK_H}
                  rx={BACK_H * 0.48}
                  fill={pal.back}
                  stroke={pal.stroke}
                  strokeWidth={0.7}
                  vectorEffect="non-scaling-stroke"
                />
                {/* Backrest sheen */}
                <rect
                  x={CW * 0.12} y={BACK_H * 0.22}
                  width={CW * 0.58} height={BACK_H * 0.32}
                  rx={1} fill="white" opacity={0.32}
                />

                {/* ── Back posts ── */}
                <rect
                  x={CW * 0.10} y={BACK_H}
                  width={CW * 0.14} height={POST_H}
                  rx={1.2} fill={pal.back}
                />
                <rect
                  x={CW * 0.76} y={BACK_H}
                  width={CW * 0.14} height={POST_H}
                  rx={1.2} fill={pal.back}
                />

                {/* ── Seat cushion ── */}
                <rect
                  x={0} y={BACK_H + POST_H}
                  width={CW} height={SEAT_H}
                  rx={SEAT_H * 0.24}
                  fill={pal.seat}
                  stroke={pal.stroke}
                  strokeWidth={0.7}
                  vectorEffect="non-scaling-stroke"
                />
                {/* Seat highlight */}
                <rect
                  x={CW * 0.10} y={BACK_H + POST_H + SEAT_H * 0.16}
                  width={CW * 0.65} height={SEAT_H * 0.22}
                  rx={2} fill="white" opacity={0.42}
                />
              </g>
            </g>
          );
        })}

        {/* ── Entrance indicator ─────────────────────────────────────────────── */}
        {/* Arrow points upward then rotated to point INTO room */}
        <g transform={`translate(${eX},${eY}) rotate(${eRot})`}>
          {/* Arrow pointing up into room */}
          <polygon
            points={`${-arrowW * 0.6},0 ${arrowW * 0.6},0 0,${-arrowH}`}
            fill="#22c55e"
            stroke="#15803d"
            strokeWidth={1.5}
            opacity={0.88}
          />
          {/* Base bar */}
          <rect
            x={-arrowW * 0.6} y={0}
            width={arrowW * 1.2} height={arrowH * 0.22}
            rx={2} fill="#22c55e" opacity={0.88}
          />
          {/* Label */}
          <text
            x={0} y={arrowH * 0.52}
            textAnchor="middle" dominantBaseline="middle"
            fill="#15803d" fontSize={Math.max(7, arrowH * 0.38)} fontWeight="700"
            fontFamily="Inter, system-ui, sans-serif"
            style={{ userSelect: "none" }}
          >
            ENTRANCE
          </text>
        </g>

        {/* ── Hover tooltip ─────────────────────────────────────────────────── */}
        {hoveredChair && (() => {
          const tipCx    = hoveredChair.x + PAD;
          const tipCy    = hoveredChair.y + PAD;
          const text     = `${hoveredChair.label}  ${hoveredChair.statusText ? "— " + hoveredChair.statusText : ""}`;
          const textW    = Math.min(text.length * 5.6 + 18, viewW - 8);
          let tipX       = tipCx - textW / 2;
          let tipY       = tipCy - CH - 14;
          tipX           = Math.max(4, Math.min(tipX, viewW - textW - 4));
          if (tipY < 4) tipY = tipCy + CH + 4;

          return (
            <g key="tooltip" style={{ pointerEvents: "none" }}>
              <rect
                x={tipX} y={tipY}
                width={textW} height={18}
                rx={4}
                fill="#1e293b" opacity={0.88}
              />
              <text
                x={tipX + textW / 2} y={tipY + 9}
                textAnchor="middle" dominantBaseline="middle"
                fill="white" fontSize={9}
                fontFamily="Inter, system-ui, sans-serif"
              >
                {text}
              </text>
            </g>
          );
        })()}
      </svg>

      {/* ── Stats legend strip ─────────────────────────────────────────────── */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-xs">
        <span className="flex items-center gap-1.5 font-medium text-green-700">
          <span className="h-3 w-3 rounded-sm bg-green-500 inline-block" />
          {stats.available} Available
        </span>
        <span className="flex items-center gap-1.5 font-medium text-orange-700">
          <span className="h-3 w-3 rounded-sm bg-orange-500 inline-block" />
          {stats.booked} Booked
        </span>
        <span className="flex items-center gap-1.5 font-medium text-red-600">
          <span className="h-3 w-3 rounded-sm bg-red-500 inline-block" />
          {stats.inUse} In Use
        </span>
        <span className="flex items-center gap-1.5 font-medium text-amber-700">
          <span className="h-3 w-3 rounded-sm bg-amber-500 inline-flex items-center justify-center text-[8px] text-white">⚡</span>
          {plugTableCount} Power Tables
        </span>
        <span className="text-muted-foreground">· Click green to book, red to report</span>
      </div>
    </div>
  );
};
