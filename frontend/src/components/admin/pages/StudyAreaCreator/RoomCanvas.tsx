import { useState, useRef, useCallback, useEffect } from 'react';
import { RotateCw, Trash2, ZoomIn, ZoomOut, Move, AlertTriangle } from 'lucide-react';
import { cn } from '../../../../utils/cn';
import { EntranceSide, RoomConfig, FurnitureItem, RoomShape, getRoomMetrics, checkFurnitureCapacity, getMaxFurnitureCount, getFurnitureAreaRatio, MAX_FURNITURE_AREA_RATIO, wouldOverlapExisting } from './types';
import { FurnitureRenderer, getFurnitureSize } from './FurnitureRenderer';

interface RoomCanvasProps {
  room: RoomConfig;
  onUpdateFurniture: (furniture: FurnitureItem[]) => void;
}

const GRID_SIZE = 20;

const snap = (v: number) => Math.round(v / GRID_SIZE) * GRID_SIZE;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

// ─── Inline alignment icon components (no extra imports needed) ──────────────
const IconAlignLeft = () => (<svg width="13" height="13" viewBox="0 0 13 13" fill="currentColor"><rect x="1" y="1.5" width="1" height="10" rx="0.5"/><rect x="3" y="2.5" width="8" height="2.5" rx="0.5"/><rect x="3" y="7" width="5" height="2.5" rx="0.5"/></svg>);
const IconAlignCenterH = () => (<svg width="13" height="13" viewBox="0 0 13 13" fill="currentColor"><rect x="6" y="0.5" width="1" height="12" rx="0.5"/><rect x="1.5" y="2.5" width="10" height="2.5" rx="0.5"/><rect x="3.5" y="7" width="6" height="2.5" rx="0.5"/></svg>);
const IconAlignRight = () => (<svg width="13" height="13" viewBox="0 0 13 13" fill="currentColor"><rect x="11" y="1.5" width="1" height="10" rx="0.5"/><rect x="2" y="2.5" width="8" height="2.5" rx="0.5"/><rect x="5" y="7" width="5" height="2.5" rx="0.5"/></svg>);
const IconAlignTop = () => (<svg width="13" height="13" viewBox="0 0 13 13" fill="currentColor"><rect x="1.5" y="1" width="10" height="1" rx="0.5"/><rect x="2.5" y="2.5" width="2.5" height="8" rx="0.5"/><rect x="7" y="2.5" width="2.5" height="5" rx="0.5"/></svg>);
const IconAlignMiddleV = () => (<svg width="13" height="13" viewBox="0 0 13 13" fill="currentColor"><rect x="0.5" y="6" width="12" height="1" rx="0.5"/><rect x="2.5" y="2" width="2.5" height="9" rx="0.5"/><rect x="7" y="3.5" width="2.5" height="6" rx="0.5"/></svg>);
const IconAlignBottom = () => (<svg width="13" height="13" viewBox="0 0 13 13" fill="currentColor"><rect x="1.5" y="11" width="10" height="1" rx="0.5"/><rect x="2.5" y="2.5" width="2.5" height="8" rx="0.5"/><rect x="7" y="5.5" width="2.5" height="5" rx="0.5"/></svg>);
const IconDistributeH = () => (<svg width="13" height="13" viewBox="0 0 13 13" fill="currentColor"><rect x="1" y="1.5" width="1" height="10" rx="0.5" opacity="0.45"/><rect x="11" y="1.5" width="1" height="10" rx="0.5" opacity="0.45"/><rect x="3" y="3.5" width="2.5" height="6" rx="0.5"/><rect x="7.5" y="3.5" width="2.5" height="6" rx="0.5"/></svg>);
const IconDistributeV = () => (<svg width="13" height="13" viewBox="0 0 13 13" fill="currentColor"><rect x="1.5" y="1" width="10" height="1" rx="0.5" opacity="0.45"/><rect x="1.5" y="11" width="10" height="1" rx="0.5" opacity="0.45"/><rect x="3.5" y="3" width="6" height="2.5" rx="0.5"/><rect x="3.5" y="7.5" width="6" height="2.5" rx="0.5"/></svg>);

// ─── Snap-to-furniture/room alignment engine ─────────────────────────────────
interface SnapGuide {
  axis: 'x' | 'y';
  coord: number;
}

const SNAP_THRESHOLD = 14; // canvas px — within this range, alignment snap overrides grid snap

const computeSnapPosition = (
  rawX: number, rawY: number,
  draggedItem: FurnitureItem,
  roomFurniture: FurnitureItem[],
  roomWidth: number, roomHeight: number,
): { x: number; y: number; guides: SnapGuide[] } => {
  const size = getFurnitureSize(draggedItem.type, draggedItem.length, draggedItem.width);
  const others = roomFurniture.filter((f) => f.id !== draggedItem.id);

  // Anchor offsets within the dragged item: left edge, center, right edge
  const myXOffsets = [0, size.w / 2, size.w];
  const myYOffsets = [0, size.h / 2, size.h];

  // Collect target snap values: room edges/center + all other items' edges/centers
  const targetXValues: number[] = [0, roomWidth / 2, roomWidth];
  const targetYValues: number[] = [0, roomHeight / 2, roomHeight];
  for (const other of others) {
    const os = getFurnitureSize(other.type, other.length, other.width);
    targetXValues.push(other.x, other.x + os.w / 2, other.x + os.w);
    targetYValues.push(other.y, other.y + os.h / 2, other.y + os.h);
  }

  let bestX = rawX;
  let bestXDist = SNAP_THRESHOLD + 1;
  let bestXGuide = -1;
  for (const tx of targetXValues) {
    for (const myOff of myXOffsets) {
      const cand = tx - myOff;
      const dist = Math.abs(rawX - cand);
      if (dist < bestXDist) { bestXDist = dist; bestX = cand; bestXGuide = tx; }
    }
  }

  let bestY = rawY;
  let bestYDist = SNAP_THRESHOLD + 1;
  let bestYGuide = -1;
  for (const ty of targetYValues) {
    for (const myOff of myYOffsets) {
      const cand = ty - myOff;
      const dist = Math.abs(rawY - cand);
      if (dist < bestYDist) { bestYDist = dist; bestY = cand; bestYGuide = ty; }
    }
  }

  const guides: SnapGuide[] = [];
  // Alignment snap overrides grid snap when close enough; otherwise grid snap applies
  const finalX = bestXDist <= SNAP_THRESHOLD ? bestX : snap(rawX);
  const finalY = bestYDist <= SNAP_THRESHOLD ? bestY : snap(rawY);
  if (bestXDist <= SNAP_THRESHOLD) guides.push({ axis: 'x', coord: bestXGuide });
  if (bestYDist <= SNAP_THRESHOLD) guides.push({ axis: 'y', coord: bestYGuide });

  return {
    x: clamp(finalX, 0, roomWidth - size.w),
    y: clamp(finalY, 0, roomHeight - size.h),
    guides,
  };
};

/** Draw room shape as SVG path */
const getRoomPath = (w: number, h: number, shape: RoomShape): string => {
  switch (shape) {
    case 'rectangle':
      return `M8,8 h${w - 16} a8,8 0 0 1 8,8 v${h - 32} a8,8 0 0 1 -8,8 h-${w - 16} a8,8 0 0 1 -8,-8 v-${h - 32} a8,8 0 0 1 8,-8 z`;
    case 'l-shape': {
      const midW = w * 0.55;
      const midH = h * 0.5;
      return `M8,0 H${midW} V${midH} H${w} V${h} H0 V8 A8,8 0 0 1 8,0 Z`;
    }
    case 'u-shape': {
      const armW = w * 0.25;
      const armH = h * 0.6;
      return `M0,0 H${armW} V${armH} H${w - armW} V0 H${w} V${h} H0 Z`;
    }
    case 'circle':
      return `M${w / 2},4 A${w / 2 - 4},${h / 2 - 4} 0 1 1 ${w / 2},${h - 4} A${w / 2 - 4},${h / 2 - 4} 0 1 1 ${w / 2},4 Z`;
  }
};

const getEntrancePath = (w: number, h: number, side: EntranceSide): string => {
  const door = 64;
  switch (side) {
    case 'top': {
      const start = w / 2 - door / 2;
      const end = w / 2 + door / 2;
      return `M${start},8 L${end},8`;
    }
    case 'right': {
      const start = h / 2 - door / 2;
      const end = h / 2 + door / 2;
      return `M${w - 8},${start} L${w - 8},${end}`;
    }
    case 'left': {
      const start = h / 2 - door / 2;
      const end = h / 2 + door / 2;
      return `M8,${start} L8,${end}`;
    }
    case 'bottom':
    default: {
      const start = w / 2 - door / 2;
      const end = w / 2 + door / 2;
      return `M${start},${h - 8} L${end},${h - 8}`;
    }
  }
};

export const RoomCanvas = ({ room, onUpdateFurniture }: RoomCanvasProps) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const metrics = getRoomMetrics(room.furniture);
  const [capacityError, setCapacityError] = useState<string | null>(null);

  const maxFurniture = getMaxFurnitureCount(room.width, room.height);
  const areaRatio = getFurnitureAreaRatio(room.furniture, room.width, room.height);
  const capacityPercent = maxFurniture > 0 ? Math.round((room.furniture.length / maxFurniture) * 100) : 0;

  useEffect(() => {
    if (room.furniture.length === 0) {
      setSelectedId(null);
      return;
    }

    if (!selectedId || !room.furniture.some((item) => item.id === selectedId)) {
      setSelectedId(room.furniture[0].id);
    }
  }, [room.furniture, selectedId]);

  const fitZoom = useCallback(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const padding = 64;
    const availableWidth = Math.max(container.clientWidth - padding, 200);
    const availableHeight = Math.max(container.clientHeight - padding, 200);

    // Adaptive zoom: larger room area should render with proportionally smaller zoom.
    const widthFit = availableWidth / room.width;
    const heightFit = availableHeight / room.height;
    const viewportFitZoom = Math.min(widthFit, heightFit);

    const referenceArea = 600 * 400;
    const roomArea = Math.max(room.width * room.height, 1);
    const areaScale = Math.sqrt(roomArea / referenceArea);
    const areaAdaptiveZoom = 1 / Math.max(areaScale, 1);

    const nextZoom = Math.min(viewportFitZoom, areaAdaptiveZoom * 1.05);
    setZoom(clamp(nextZoom, 0.15, 1.2));
  }, [room.width, room.height]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    fitZoom();
    const resizeObserver = new ResizeObserver(fitZoom);
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
    };
  }, [fitZoom, room.id]);

  const getCanvasCoords = useCallback((clientX: number, clientY: number) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / zoom,
      y: (clientY - rect.top) / zoom,
    };
  }, [zoom]);

  // Handle drop from furniture panel
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setCapacityError(null);
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      const size = getFurnitureSize(data.type, data.length, data.width);

      // Validate capacity before adding
      const check = checkFurnitureCapacity(room.furniture, room.width, room.height, size.w, size.h);
      if (!check.allowed) {
        setCapacityError(check.reason);
        return;
      }

      const coords = getCanvasCoords(e.clientX, e.clientY);
      const dropX = clamp(snap(coords.x - size.w / 2), 0, room.width - size.w);
      const dropY = clamp(snap(coords.y - size.h / 2), 0, room.height - size.h);

      // Check overlap with existing furniture
      const overlapping = wouldOverlapExisting(dropX, dropY, size.w, size.h, 0, room.furniture);
      if (overlapping) {
        setCapacityError(`Cannot place here — overlaps with ${overlapping.label || 'Table ' + overlapping.tableNumber}. Drag to an empty area.`);
        return;
      }

      const nextNum = room.furniture.reduce((maxNumber, item) => Math.max(maxNumber, item.tableNumber), 0) + 1;

      const newItem: FurnitureItem = {
        id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: data.type,
        length: size.w,
        width: size.h,
        x: dropX,
        y: dropY,
        rotation: 0,
        tableNumber: nextNum,
        hasPlug: data.hasPlug ?? false,
        label: `Table ${nextNum}`,
      };
      onUpdateFurniture([...room.furniture, newItem]);
      setSelectedId(newItem.id);
    } catch { /* ignore bad drops */ }
  }, [getCanvasCoords, onUpdateFurniture, room.furniture]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  // Internal furniture dragging
  const startDrag = (e: React.MouseEvent, item: FurnitureItem) => {
    e.stopPropagation();
    setDraggingId(item.id);
    setSelectedId(item.id);
    const coords = getCanvasCoords(e.clientX, e.clientY);
    setDragOffset({ x: coords.x - item.x, y: coords.y - item.y });
  };

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!draggingId) return;
    const coords = getCanvasCoords(e.clientX, e.clientY);
    const furniture = room.furniture.find((item) => item.id === draggingId);
    if (!furniture) return;

    const rawX = coords.x - dragOffset.x;
    const rawY = coords.y - dragOffset.y;
    const { x: newX, y: newY, guides } = computeSnapPosition(
      rawX, rawY, furniture, room.furniture, room.width, room.height
    );
    setSnapGuides(guides);
    onUpdateFurniture(
      room.furniture.map((f) =>
        f.id === draggingId ? { ...f, x: newX, y: newY } : f
      )
    );
  }, [draggingId, dragOffset, getCanvasCoords, onUpdateFurniture, room.furniture, room.width, room.height]);

  const endDrag = useCallback(() => {
    setDraggingId(null);
    setSnapGuides([]);
  }, []);

  const rotateFurniture = () => {
    if (!selectedId) return;
    onUpdateFurniture(
      room.furniture.map((f) =>
        f.id === selectedId ? { ...f, rotation: (f.rotation + 90) % 360 } : f
      )
    );
  };

  const deleteFurniture = () => {
    if (!selectedId) return;
    onUpdateFurniture(room.furniture.filter((f) => f.id !== selectedId));
    setSelectedId(null);
  };

  const nudgeSelectedFurniture = useCallback((dx: number, dy: number) => {
    if (!selectedId) {
      return;
    }

    const selected = room.furniture.find((item) => item.id === selectedId);
    if (!selected) {
      return;
    }

    const size = getFurnitureSize(selected.type, selected.length, selected.width);
    const newX = clamp(snap(selected.x + dx), 0, room.width - size.w);
    const newY = clamp(snap(selected.y + dy), 0, room.height - size.h);

    onUpdateFurniture(
      room.furniture.map((item) =>
        item.id === selectedId ? { ...item, x: newX, y: newY } : item
      )
    );
  }, [selectedId, room.furniture, room.width, room.height, onUpdateFurniture]);

  const handleCanvasKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!selectedId) {
      return;
    }

    const fineStep = 10;
    const coarseStep = GRID_SIZE;
    const step = event.shiftKey ? coarseStep : fineStep;

    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        nudgeSelectedFurniture(0, -step);
        break;
      case 'ArrowDown':
        event.preventDefault();
        nudgeSelectedFurniture(0, step);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        nudgeSelectedFurniture(-step, 0);
        break;
      case 'ArrowRight':
        event.preventDefault();
        nudgeSelectedFurniture(step, 0);
        break;
      case 'Delete':
      case 'Backspace':
        event.preventDefault();
        deleteFurniture();
        break;
      case 'r':
      case 'R':
        event.preventDefault();
        rotateFurniture();
        break;
      default:
        break;
    }
  }, [selectedId, nudgeSelectedFurniture]);

  // ─── Alignment helpers ────────────────────────────────────────────────────
  const alignSelected = useCallback((direction: 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom') => {
    if (!selectedId) return;
    const item = room.furniture.find((f) => f.id === selectedId);
    if (!item) return;
    const size = getFurnitureSize(item.type, item.length, item.width);
    let newX = item.x;
    let newY = item.y;
    switch (direction) {
      case 'left':     newX = 0; break;
      case 'center-h': newX = Math.round((room.width - size.w) / 2); break;
      case 'right':    newX = room.width - size.w; break;
      case 'top':      newY = 0; break;
      case 'center-v': newY = Math.round((room.height - size.h) / 2); break;
      case 'bottom':   newY = room.height - size.h; break;
    }
    onUpdateFurniture(room.furniture.map((f) => f.id === selectedId ? { ...f, x: newX, y: newY } : f));
  }, [selectedId, room.furniture, room.width, room.height, onUpdateFurniture]);

  const distributeAll = useCallback((axis: 'h' | 'v') => {
    if (room.furniture.length < 3) return;
    if (axis === 'h') {
      const sorted = [...room.furniture].sort((a, b) => a.x - b.x);
      const firstX = sorted[0].x;
      const lastItem = sorted[sorted.length - 1];
      const lastSz = getFurnitureSize(lastItem.type, lastItem.length, lastItem.width);
      const totalSpace = lastItem.x + lastSz.w - firstX;
      const totalItemW = sorted.reduce((s, f) => s + getFurnitureSize(f.type, f.length, f.width).w, 0);
      const gap = (totalSpace - totalItemW) / (sorted.length - 1);
      let curX = firstX;
      const updated = sorted.map((item) => {
        const sz = getFurnitureSize(item.type, item.length, item.width);
        const out = { ...item, x: Math.round(curX) };
        curX += sz.w + gap;
        return out;
      });
      onUpdateFurniture(room.furniture.map((f) => updated.find((u) => u.id === f.id) ?? f));
    } else {
      const sorted = [...room.furniture].sort((a, b) => a.y - b.y);
      const firstY = sorted[0].y;
      const lastItem = sorted[sorted.length - 1];
      const lastSz = getFurnitureSize(lastItem.type, lastItem.length, lastItem.width);
      const totalSpace = lastItem.y + lastSz.h - firstY;
      const totalItemH = sorted.reduce((s, f) => s + getFurnitureSize(f.type, f.length, f.width).h, 0);
      const gap = (totalSpace - totalItemH) / (sorted.length - 1);
      let curY = firstY;
      const updated = sorted.map((item) => {
        const sz = getFurnitureSize(item.type, item.length, item.width);
        const out = { ...item, y: Math.round(curY) };
        curY += sz.h + gap;
        return out;
      });
      onUpdateFurniture(room.furniture.map((f) => updated.find((u) => u.id === f.id) ?? f));
    }
  }, [room.furniture, onUpdateFurniture]);

  // Grid pattern
  const gridLines = [];
  for (let x = 0; x <= room.width; x += GRID_SIZE) {
    gridLines.push(
      <line key={`gv-${x}`} x1={x} y1={0} x2={x} y2={room.height} stroke="currentColor" strokeWidth={0.3} opacity={0.15} />
    );
  }
  for (let y = 0; y <= room.height; y += GRID_SIZE) {
    gridLines.push(
      <line key={`gh-${y}`} x1={0} y1={y} x2={room.width} y2={y} stroke="currentColor" strokeWidth={0.3} opacity={0.15} />
    );
  }

  return (
    <div className="flex flex-col flex-1 min-w-0 min-h-[420px]">
      {/* Toolbar */}
      <div className="flex items-center gap-x-2 gap-y-1.5 px-3 py-2 bg-card border-b border-border flex-wrap md:px-4">
        <span className="text-xs font-semibold text-foreground mr-2">{room.name}</span>
        <span className="text-[10px] text-muted-foreground">{room.width}×{room.height}px</span>
        <span className="text-[10px] px-2 py-1 rounded-full bg-primary/10 text-primary">{metrics.tables} tables</span>
        <span className="text-[10px] px-2 py-1 rounded-full bg-green-500/10 text-green-600 dark:text-green-300">{metrics.chairs} chairs</span>
        <span className="text-[10px] px-2 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-300">{metrics.plugTables} plug tables</span>
        <div className="flex-1" />

        <button onClick={() => setZoom((z) => Math.min(z + 0.15, 2))}
          className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
          <ZoomIn size={14} />
        </button>
        <span className="text-[10px] font-mono text-muted-foreground w-10 text-center">{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom((z) => Math.max(z - 0.15, 0.15))}
          className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
          <ZoomOut size={14} />
        </button>
        <button
          onClick={fitZoom}
          className="px-2.5 h-7 rounded-lg bg-muted flex items-center justify-center text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
          title="Fit room to screen"
        >
          Fit
        </button>
        <div className="w-px h-5 bg-border mx-1" />

        <button onClick={rotateFurniture} disabled={!selectedId}
          className={cn("w-7 h-7 rounded-lg bg-muted flex items-center justify-center transition-colors",
            selectedId ? "text-primary hover:bg-primary/10" : "text-muted-foreground/30 cursor-not-allowed")}>
          <RotateCw size={14} />
        </button>
        <button onClick={deleteFurniture} disabled={!selectedId}
          className={cn("w-7 h-7 rounded-lg bg-muted flex items-center justify-center transition-colors",
            selectedId ? "text-red-500 hover:bg-red-500/10" : "text-muted-foreground/30 cursor-not-allowed")}>
          <Trash2 size={14} />
        </button>
        <span className="text-[10px] text-muted-foreground ml-2 hidden sm:inline">
          <Move size={10} className="inline mr-1" />Drag to move · Click to select · Arrows nudge · Shift+Arrow bigger step · R rotate
        </span>
      </div>

      {/* Capacity indicator */}
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-border bg-muted/30">
        <span className="text-[10px] font-semibold text-muted-foreground whitespace-nowrap">Capacity</span>
        <div className="flex-1 h-2 rounded-full bg-border overflow-hidden max-w-[180px]">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-300',
              areaRatio > MAX_FURNITURE_AREA_RATIO
                ? 'bg-red-500'
                : areaRatio > 0.35
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
            )}
            style={{ width: `${Math.min(100, Math.round(areaRatio * 100 / MAX_FURNITURE_AREA_RATIO))}%` }}
          />
        </div>
        <span className={cn(
          'text-[10px] font-medium whitespace-nowrap',
          areaRatio > MAX_FURNITURE_AREA_RATIO ? 'text-red-500' : areaRatio > 0.35 ? 'text-amber-500' : 'text-muted-foreground'
        )}>
          {Math.round(areaRatio * 100)}% area
        </span>
        <div className="w-px h-3.5 bg-border" />
        <span className={cn(
          'text-[10px] font-medium whitespace-nowrap',
          room.furniture.length >= maxFurniture ? 'text-red-500' : capacityPercent > 75 ? 'text-amber-500' : 'text-muted-foreground'
        )}>
          {room.furniture.length}/{maxFurniture} tables
        </span>
      </div>

      {/* Capacity error banner */}
      {capacityError && (
        <div className="flex items-center gap-2 px-3 py-2 border-b border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400">
          <AlertTriangle size={14} className="flex-shrink-0" />
          <span className="text-xs font-medium">{capacityError}</span>
          <button
            onClick={() => setCapacityError(null)}
            className="ml-auto text-[10px] font-semibold hover:text-red-500 transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── Alignment toolbar (visible when a furniture item is selected) ── */}
      {selectedId && (
        <div className="flex items-center gap-1 px-3 py-1.5 border-b border-border bg-muted/40 flex-wrap">
          <span className="text-[10px] font-semibold text-muted-foreground mr-1 select-none">Align</span>
          {(
            [['left','Align Left'], ['center-h','Center Horizontal'], ['right','Align Right']] as [Parameters<typeof alignSelected>[0], string][]
          ).map(([dir, label]) => (
            <button key={dir} onClick={() => alignSelected(dir)} title={label}
              className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
              {dir === 'left' && <IconAlignLeft />}
              {dir === 'center-h' && <IconAlignCenterH />}
              {dir === 'right' && <IconAlignRight />}
            </button>
          ))}
          <div className="w-px h-4 bg-border mx-0.5" />
          {(
            [['top','Align Top'], ['center-v','Center Vertical'], ['bottom','Align Bottom']] as [Parameters<typeof alignSelected>[0], string][]
          ).map(([dir, label]) => (
            <button key={dir} onClick={() => alignSelected(dir)} title={label}
              className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
              {dir === 'top' && <IconAlignTop />}
              {dir === 'center-v' && <IconAlignMiddleV />}
              {dir === 'bottom' && <IconAlignBottom />}
            </button>
          ))}
          {room.furniture.length >= 3 && (
            <>
              <div className="w-px h-4 bg-border mx-0.5" />
              <span className="text-[10px] font-semibold text-muted-foreground mr-0.5 select-none">Distribute</span>
              <button onClick={() => distributeAll('h')} title="Distribute evenly horizontal"
                className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                <IconDistributeH />
              </button>
              <button onClick={() => distributeAll('v')} title="Distribute evenly vertical"
                className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                <IconDistributeV />
              </button>
            </>
          )}
          <div className="flex-1" />
          <span className="text-[10px] text-muted-foreground/60 hidden md:inline select-none">Snap guides active while dragging</span>
        </div>
      )}

      {/* Canvas */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto bg-muted/30 relative focus:outline-none focus:ring-2 focus:ring-primary/20"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => setSelectedId(null)}
        tabIndex={0}
        onKeyDown={handleCanvasKeyDown}
      >
        <div className="min-w-full min-h-full p-8 flex justify-center items-start">
          <svg
            ref={svgRef}
            width={room.width * zoom}
            height={room.height * zoom}
            viewBox={`0 0 ${room.width} ${room.height}`}
            className="block select-none"
            style={{ cursor: draggingId ? 'grabbing' : 'default' }}
            onMouseMove={onMouseMove}
            onMouseUp={endDrag}
            onMouseLeave={endDrag}
          >
            {/* Background */}
            <rect width={room.width} height={room.height} fill="hsl(var(--card))" rx={8} />

            {/* Room floor */}
            <path
              d={getRoomPath(room.width, room.height, room.shape)}
              fill={`${room.color}10`}
              stroke={room.color}
              strokeWidth={2}
              strokeDasharray={room.shape === 'circle' ? '0' : '0'}
            />

            {/* Entrance marker */}
            <path
              d={getEntrancePath(room.width, room.height, room.entranceSide)}
              stroke="#f59e0b"
              strokeWidth={6}
              strokeLinecap="round"
            />

            {/* Grid */}
            <g className="text-slate-400">{gridLines}</g>

            {/* Snap alignment guides */}
            {snapGuides.map((guide, i) =>
              guide.axis === 'x' ? (
                <line key={`sg-x-${i}`} x1={guide.coord} y1={0} x2={guide.coord} y2={room.height}
                  stroke="#f59e0b" strokeWidth={1} strokeDasharray="5 3" opacity={0.9} />
              ) : (
                <line key={`sg-y-${i}`} x1={0} y1={guide.coord} x2={room.width} y2={guide.coord}
                  stroke="#f59e0b" strokeWidth={1} strokeDasharray="5 3" opacity={0.9} />
              )
            )}

            {/* Room floor inner pattern */}
            <path
              d={getRoomPath(room.width, room.height, room.shape)}
              fill="none"
              stroke={room.color}
              strokeWidth={0.5}
              strokeDasharray="4 4"
              opacity={0.3}
            />

            {/* Furniture items */}
            {room.furniture.map((item) => {
              const size = getFurnitureSize(item.type, item.length, item.width);
              const isSelected = selectedId === item.id;
              return (
                <g
                  key={item.id}
                  transform={`translate(${item.x}, ${item.y}) rotate(${item.rotation}, ${size.w / 2}, ${size.h / 2})`}
                  onMouseDown={(e) => startDrag(e, item)}
                  onClick={(e) => { e.stopPropagation(); setSelectedId(item.id); }}
                  style={{ cursor: draggingId === item.id ? 'grabbing' : 'grab' }}
                >
                  {/* Selection highlight */}
                  {isSelected && (
                    <rect
                      x={-3}
                      y={-3}
                      width={size.w + 6}
                      height={size.h + 6}
                      rx={6}
                      fill="none"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      strokeDasharray="6 3"
                    >
                      <animate attributeName="stroke-dashoffset" values="0;18" dur="1s" repeatCount="indefinite" />
                    </rect>
                  )}
                  <foreignObject width={size.w} height={size.h}>
                    <FurnitureRenderer
                      type={item.type}
                      hasPlug={item.hasPlug}
                      tableNumber={item.tableNumber}
                      length={item.length}
                      width={item.width}
                    />
                  </foreignObject>
                </g>
              );
            })}

            {/* Wall labels */}
            <text x={room.width / 2} y={room.height - 6} textAnchor="middle" fill={room.color} fontSize={9} opacity={0.5} fontFamily="Inter, sans-serif">
              {room.width / 100}m
            </text>
            <text x={6} y={room.height / 2} textAnchor="middle" fill={room.color} fontSize={9} opacity={0.5} fontFamily="Inter, sans-serif"
              transform={`rotate(-90, 6, ${room.height / 2})`}>
              {room.height / 100}m
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
};
