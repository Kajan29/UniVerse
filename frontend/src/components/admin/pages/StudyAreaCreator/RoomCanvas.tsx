import { useState, useRef, useCallback, useEffect } from 'react';
import { RotateCw, Trash2, ZoomIn, ZoomOut, Move } from 'lucide-react';
import { cn } from '../../../../utils/cn';
import { EntranceSide, RoomConfig, FurnitureItem, RoomShape, getRoomMetrics } from './types';
import { FurnitureRenderer, getFurnitureSize } from './FurnitureRenderer';

interface RoomCanvasProps {
  room: RoomConfig;
  onUpdateFurniture: (furniture: FurnitureItem[]) => void;
}

const GRID_SIZE = 20;

const snap = (v: number) => Math.round(v / GRID_SIZE) * GRID_SIZE;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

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
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const metrics = getRoomMetrics(room.furniture);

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
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      const coords = getCanvasCoords(e.clientX, e.clientY);
      const size = getFurnitureSize(data.type, data.length, data.width);
      const nextNum = room.furniture.reduce((maxNumber, item) => Math.max(maxNumber, item.tableNumber), 0) + 1;

      const newItem: FurnitureItem = {
        id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: data.type,
        length: size.w,
        width: size.h,
        x: clamp(snap(coords.x - size.w / 2), 0, room.width - size.w),
        y: clamp(snap(coords.y - size.h / 2), 0, room.height - size.h),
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

    const size = getFurnitureSize(furniture.type, furniture.length, furniture.width);
    const newX = clamp(snap(coords.x - dragOffset.x), 0, room.width - size.w);
    const newY = clamp(snap(coords.y - dragOffset.y), 0, room.height - size.h);
    onUpdateFurniture(
      room.furniture.map((f) =>
        f.id === draggingId ? { ...f, x: newX, y: newY } : f
      )
    );
  }, [draggingId, dragOffset, getCanvasCoords, onUpdateFurniture, room.furniture]);

  const endDrag = useCallback(() => {
    setDraggingId(null);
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
    <div className="flex flex-col flex-1 min-w-0">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-4 py-2 bg-card border-b border-border flex-wrap">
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
          <Move size={10} className="inline mr-1" />Drag to move · Click to select
        </span>
      </div>

      {/* Canvas */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto bg-muted/30 relative"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => setSelectedId(null)}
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
