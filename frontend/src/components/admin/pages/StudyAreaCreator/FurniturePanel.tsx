import { useState } from 'react';
import { Plug, PlugZap, GripVertical } from 'lucide-react';
import { cn } from '../../../../utils/cn';
import { TableType, TABLE_LABELS, DragItem, getChairCountForType } from './types';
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

  const togglePlug = (type: TableType) => {
    setPlugStates((prev) => ({ ...prev, [type]: !prev[type] }));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <div className="w-1.5 h-5 rounded-full bg-gradient-to-b from-indigo-500 to-purple-600" />
        <h3 className="text-sm font-bold text-foreground">Furniture Library</h3>
      </div>
      <p className="text-[10px] text-muted-foreground leading-relaxed">
        Toggle plug icon before dragging. Drag furniture onto the canvas.
      </p>

      {furnitureOptions.map((opt) => {
        const hasPlug = plugStates[opt.type];
        const chairCount = getChairCountForType(opt.type);
        return (
          <div key={opt.type} className="bg-muted/50 border border-border rounded-2xl p-3 space-y-3 shadow-[0_12px_32px_rgba(15,23,42,0.12)]">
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
              <span className="rounded-full bg-slate-800 px-2 py-1 text-slate-200">{chairCount} seats</span>
              <span className="rounded-full bg-indigo-500/10 px-2 py-1 text-indigo-300">Study layout</span>
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">{opt.desc}</p>
            <div
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/json', JSON.stringify({ type: opt.type, hasPlug }));
                e.dataTransfer.effectAllowed = 'copy';
                onDragStart({ type: opt.type, hasPlug });
              }}
              className="cursor-grab active:cursor-grabbing bg-background/70 border border-dashed border-border rounded-2xl p-3 flex items-center gap-2 hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all group"
            >
              <GripVertical size={14} className="text-muted-foreground group-hover:text-indigo-400 transition-colors flex-shrink-0" />
              <div className="flex-1 flex justify-center">
                <FurnitureRenderer type={opt.type} hasPlug={hasPlug} tableNumber={0} scale={0.85} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
