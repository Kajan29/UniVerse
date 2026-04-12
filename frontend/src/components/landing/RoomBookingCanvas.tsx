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

// Booked / in-use override (same for all tables)
const CHAIR_OVERRIDE: Partial<Record<ChairStatus, { back: string; stroke: string; seat: string }>> = {
  booked:   { back: "#dc2626", stroke: "#b91c1c", seat: "#fee2e2" },
  "in-use": { back: "#991b1b", stroke: "#7f1d1d", seat: "#fecaca" },
};

// Available colours match admin THEME per table-type so chairs are visually
// grouped with their parent table (blue / purple / green).
const AVAIL_PALETTE: Record<string, { back: string; stroke: string; seat: string }> = {
  "one-side-2chair":    { back: "#0369a1", stroke: "#0284c7", seat: "#e0f2fe" },
  "double-side-2chair": { back: "#6d28d9", stroke: "#7c3aed", seat: "#ede9fe" },
  "double-side-3chair": { back: "#047857", stroke: "#059669", seat: "#d1fae5" },
  default:              { back: "#16a34a", stroke: "#15803d", seat: "#dcfce7" },
};

const TABLE_PALETTE: Record<string, { fill0: string; fill1: string; border: string; label: string }> = {
  "double-side-3chair": { fill0: "#f0fdf4", fill1: "#bbf7d0", border: "#059669", label: "#047857" },
  "double-side-2chair": { fill0: "#faf5ff", fill1: "#ddd6fe", border: "#7c3aed", label: "#6d28d9" },
  "one-side-2chair":    { fill0: "#f0f9ff", fill1: "#bae6fd", border: "#0284c7", label: "#0369a1" },
  default:              { fill0: "#f1f5f9", fill1: "#e2e8f0", border: "#94a3b8", label: "#334155" },
};

// ─── Table inner surface ratios (matching admin FurnitureRenderer CONFIGS) ────
// Each type's bounding box includes space for chairs; only the inner table
// surface should be drawn as a filled rectangle. Ratios are relative to
// the furniture item's (length, width) bounding box.
const TABLE_SURFACE: Record<string, { rx: number; ry: number; rw: number; rh: number }> = {
  "one-side-2chair":    { rx: 8 / 90,  ry: 24 / 60, rw: 74 / 90,   rh: 22 / 60 },
  "double-side-2chair": { rx: 8 / 90,  ry: 26 / 80, rw: 74 / 90,   rh: 24 / 80 },
  "double-side-3chair": { rx: 8 / 120, ry: 26 / 80, rw: 104 / 120, rh: 24 / 80 },
};

// ─── Admin template defaults (for computing per-table chair scale) ────────────
const TABLE_DEFAULTS: Record<string, { w: number; h: number }> = {
  "one-side-2chair":    { w: 90,  h: 60 },
  "double-side-2chair": { w: 90,  h: 80 },
  "double-side-3chair": { w: 120, h: 80 },
};
const CHAIR_SCALE = 1.3;                 // scale chairs up for better visibility
const ADMIN_CW = 22 * CHAIR_SCALE;      // template chair width (px)
const ADMIN_BACK_H = 5 * CHAIR_SCALE;
const ADMIN_POST_H = 4 * CHAIR_SCALE;
const ADMIN_SEAT_H = 10 * CHAIR_SCALE;
const ADMIN_CH = ADMIN_BACK_H + ADMIN_POST_H + ADMIN_SEAT_H;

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

  // ── tableNumber → furniture type lookup ────────────────────────────────────
  const tableTypeMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const f of room.furniture) {
      map.set(f.tableNumber, f.type.trim().toLowerCase());
    }
    return map;
  }, [room.furniture]);

  // ── Per-table chair dimensions (admin uses scale(lS, wS) per table) ─────────
  const chairDimsMap = useMemo(() => {
    const map = new Map<number, { cw: number; ch: number; backH: number; postH: number; seatH: number }>();
    for (const f of room.furniture) {
      const key  = f.type.trim().toLowerCase();
      const defs = TABLE_DEFAULTS[key] ?? { w: 90, h: 60 };
      const lS   = (f.length > 0 ? f.length : defs.w) / defs.w;
      const wS   = (f.width  > 0 ? f.width  : defs.h) / defs.h;
      map.set(f.tableNumber, {
        cw:    ADMIN_CW     * lS,
        backH: ADMIN_BACK_H * wS,
        postH: ADMIN_POST_H * wS,
        seatH: ADMIN_SEAT_H * wS,
        ch:    ADMIN_CH     * wS,
      });
    }
    return map;
  }, [room.furniture]);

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

        {/* ── Tables (inner surface only, matching admin FurnitureRenderer) ── */}
        {room.furniture.map((item) => {
          const key      = item.type.trim().toLowerCase();
          const pal      = TABLE_PALETTE[key] ?? TABLE_PALETTE.default;
          const gradId   = `rcb-tg-${item.id}`;
          const surf     = TABLE_SURFACE[key];

          // Bounding box in SVG coords (used for rotation pivot)
          const bboxX    = item.x + PAD;
          const bboxY    = item.y + PAD;
          const bboxCX   = bboxX + item.length / 2;
          const bboxCY   = bboxY + item.width / 2;

          // Inner table surface (smaller rect, chairs sit outside)
          const tX       = surf ? bboxX + item.length * surf.rx : bboxX;
          const tY       = surf ? bboxY + item.width  * surf.ry : bboxY;
          const tL       = surf ? Math.max(item.length * surf.rw, 40) : Math.max(item.length, 40);
          const tH       = surf ? Math.max(item.width  * surf.rh, 14) : Math.max(item.width,  20);
          const cx       = tX + tL / 2;
          const cy       = tY + tH / 2;
          const fontSize = Math.min(tH * 0.38, tL * 0.14, 13) ;
          const tLabel   = item.tableNumber > 0 ? `T${item.tableNumber}` : (item.label || "T");

          return (
            <g key={item.id} transform={`rotate(${item.rotation ?? 0}, ${bboxCX}, ${bboxCY})`}>
              <defs>
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%"   stopColor={pal.fill0} />
                  <stop offset="100%" stopColor={pal.fill1} />
                </linearGradient>
                <filter id={`rcb-ts-${item.id}`} x="-10%" y="-10%" width="120%" height="130%">
                  <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor={pal.border} floodOpacity="0.25" />
                </filter>
              </defs>

              {/* Table surface */}
              <rect
                x={tX} y={tY} width={tL} height={tH}
                rx={7}
                fill={`url(#${gradId})`}
                stroke={pal.border}
                strokeWidth={2}
                filter={`url(#rcb-ts-${item.id})`}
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
          const isSelected  = selectedChairId === chair.chairId;
          const isHovered   = hoveredId        === chair.chairId;
          const isClickable = status === "available" || status === "booked" || status === "in-use";
          const cx          = chair.x + PAD;
          const cy          = chair.y + PAD;

          // Per-table chair dimensions (matches admin scale(lS, wS))
          const dims     = chairDimsMap.get(chair.tableNumber) ?? { cw: ADMIN_CW, ch: ADMIN_CH, backH: ADMIN_BACK_H, postH: ADMIN_POST_H, seatH: ADMIN_SEAT_H };
          const CW       = dims.cw;
          const CH       = dims.ch;
          const BACK_H   = dims.backH;
          const POST_H   = dims.postH;
          const SEAT_H   = dims.seatH;

          // Colour: booked/in-use override; available uses table-type colour
          const tableType = tableTypeMap.get(chair.tableNumber) ?? "default";
          const pal = CHAIR_OVERRIDE[status] ?? AVAIL_PALETTE[tableType] ?? AVAIL_PALETTE.default;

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
          const hDims    = chairDimsMap.get(hoveredChair.tableNumber);
          const hCH      = hDims?.ch ?? ADMIN_CH;
          const text     = `${hoveredChair.label}  ${hoveredChair.statusText ? "— " + hoveredChair.statusText : ""}`;
          const textW    = Math.min(text.length * 5.6 + 18, viewW - 8);
          let tipX       = tipCx - textW / 2;
          let tipY       = tipCy - hCH - 14;
          tipX           = Math.max(4, Math.min(tipX, viewW - textW - 4));
          if (tipY < 4) tipY = tipCy + hCH + 4;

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
        <span className="flex items-center gap-1.5 font-medium text-blue-700">
          <span className="h-3 w-3 rounded-sm inline-block" style={{ background: "#0369a1" }} />
          2-seat (blue)
        </span>
        <span className="flex items-center gap-1.5 font-medium text-purple-700">
          <span className="h-3 w-3 rounded-sm inline-block" style={{ background: "#6d28d9" }} />
          4-seat (purple)
        </span>
        <span className="flex items-center gap-1.5 font-medium text-green-700">
          <span className="h-3 w-3 rounded-sm inline-block" style={{ background: "#047857" }} />
          6-seat (green)
        </span>
        <span className="mx-1 text-muted-foreground">|</span>
        <span className="flex items-center gap-1.5 font-medium text-red-600">
          <span className="h-3 w-3 rounded-sm bg-red-500 inline-block" />
          {stats.booked} Booked
        </span>
        <span className="flex items-center gap-1.5 font-medium text-red-800">
          <span className="h-3 w-3 rounded-sm bg-red-800 inline-block" />
          {stats.inUse} In Use
        </span>
        <span className="flex items-center gap-1.5 font-medium text-amber-700">
          <span className="h-3 w-3 rounded-sm bg-amber-500 inline-flex items-center justify-center text-[8px] text-white">⚡</span>
          {plugTableCount} Power Tables
        </span>
        <span className="text-muted-foreground">· Click to book</span>
      </div>
    </div>
  );
};
