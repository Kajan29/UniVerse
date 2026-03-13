import { useState } from 'react';
import { Plug, PlugZap, GripVertical } from 'lucide-react';
import { cn } from '../../../../utils/cn';
import { TableType, TABLE_LABELS, DragItem, FURNITURE_DEFAULT_SIZE, FURNITURE_SIZE_LIMITS, getChairCountForType } from './types';
import { FurnitureRenderer } from './FurnitureRenderer';

interface FurniturePanelProps {
  onDragStart: (item: DragItem) => void;
}

const furnitureOptions: { type: TableType; desc: string; bestFor: string }[] = [
  { type: 'one-side-2chair', desc: 'Compact single-facing layout for focused study', bestFor: 'Quiet corners' },
  { type: 'double-side-2chair', desc: 'Balanced four-seat layout for shared study sessions', bestFor: 'Regular study rooms' },
  { type: 'double-side-3chair', desc: 'High-capacity table for group work and tutoring blocks', bestFor: 'Collaborative zones' },
];

export const FurniturePanel = ({ onDragStart }: FurniturePanelProps) => {
  const [plugStates, setPlugStates] = useState<Record<TableType, boolean>>({
    'one-side-2chair': false,
    'double-side-2chair': false,
    'double-side-3chair': false,
  });
  const [sizeByType, setSizeByType] = useState<Record<TableType, { length: number; width: number }>>(FURNITURE_DEFAULT_SIZE);

  const togglePlug = (type: TableType) => {
    setPlugStates((prev) => ({ ...prev, [type]: !prev[type] }));
  };

  const updateSize = (type: TableType, key: 'length' | 'width', rawValue: string) => {
    const limits = key === 'length'
      ? { min: FURNITURE_SIZE_LIMITS.minLength, max: FURNITURE_SIZE_LIMITS.maxLength }
      : { min: FURNITURE_SIZE_LIMITS.minWidth, max: FURNITURE_SIZE_LIMITS.maxWidth };

    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) {
      return;
    }

    setSizeByType((prev) => ({
      ...prev,
      [type]: {
        ...prev[type],
        [key]: Math.min(limits.max, Math.max(limits.min, Math.round(parsed))),
      },
    }));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <div className="w-1.5 h-5 rounded-full gradient-primary" />
        <h3 className="text-sm font-bold text-foreground">Furniture Library</h3>
      </div>
      <p className="text-[10px] text-muted-foreground leading-relaxed">
        Toggle plug icon before dragging. Drag furniture onto the canvas.
      </p>

      {furnitureOptions.map((opt) => {
        const hasPlug = plugStates[opt.type];
        const chairCount = getChairCountForType(opt.type);
        const currentSize = sizeByType[opt.type];
        return (
          <div key={opt.type} className="bg-card border border-border rounded-2xl p-3 space-y-3 shadow-card">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-foreground block">{TABLE_LABELS[opt.type]}</span>
                <span className="text-[10px] text-muted-foreground">Best for {opt.bestFor}</span>
              </div>
              <button
                onClick={() => togglePlug(opt.type)}
                className={cn(
                  "flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium border transition-all",
                  hasPlug
                    ? "border-amber-500/50 bg-amber-500/10 text-amber-400"
                    : "border-border bg-muted text-muted-foreground hover:border-amber-500/30"
                )}
                title={hasPlug ? "Has power plug" : "No power plug"}
              >
                {hasPlug ? <PlugZap size={10} /> : <Plug size={10} />}
                {hasPlug ? 'Plug' : 'No Plug'}
              </button>
            </div>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="rounded-full bg-muted px-2 py-1 text-foreground">{chairCount} seats</span>
              <span className="rounded-full bg-primary/10 px-2 py-1 text-primary">Study layout</span>
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">{opt.desc}</p>

            <div className="grid grid-cols-2 gap-2">
              <label className="text-[10px] text-muted-foreground">
                Length
                <input
                  type="number"
                  value={currentSize.length}
                  min={FURNITURE_SIZE_LIMITS.minLength}
                  max={FURNITURE_SIZE_LIMITS.maxLength}
                  onChange={(e) => updateSize(opt.type, 'length', e.target.value)}
                  className="mt-1 w-full h-8 rounded-lg border border-border bg-muted px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
                />
              </label>
              <label className="text-[10px] text-muted-foreground">
                Width
                <input
                  type="number"
                  value={currentSize.width}
                  min={FURNITURE_SIZE_LIMITS.minWidth}
                  max={FURNITURE_SIZE_LIMITS.maxWidth}
                  onChange={(e) => updateSize(opt.type, 'width', e.target.value)}
                  className="mt-1 w-full h-8 rounded-lg border border-border bg-muted px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
                />
              </label>
            </div>

            <div
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/json', JSON.stringify({
                  type: opt.type,
                  hasPlug,
                  length: currentSize.length,
                  width: currentSize.width,
                }));
                e.dataTransfer.effectAllowed = 'copy';
                onDragStart({ type: opt.type, hasPlug, length: currentSize.length, width: currentSize.width });
              }}
              className="cursor-grab active:cursor-grabbing bg-background border border-dashed border-border rounded-2xl p-3 flex items-center gap-2 hover:border-primary/50 hover:bg-primary/5 transition-all group"
            >
              <GripVertical size={14} className="text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
              <div className="flex-1 flex justify-center">
                <FurnitureRenderer
                  type={opt.type}
                  hasPlug={hasPlug}
                  tableNumber={0}
                  length={currentSize.length}
                  width={currentSize.width}
                  scale={0.85}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
