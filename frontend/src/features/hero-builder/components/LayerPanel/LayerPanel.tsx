/**
 * LayerPanel - Layer management panel for Hero Builder
 *
 * Displays all canvas elements in a list ordered by z-index.
 * Provides controls for:
 * - Selecting elements
 * - Reordering layers (bring forward/send backward)
 * - Toggling visibility
 * - Locking/unlocking elements
 * - Deleting elements
 */

import React from 'react';
import {
  Layers,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ChevronUp,
  ChevronDown,
  ChevronsUp,
  ChevronsDown,
  Trash2,
  Copy,
  Type,
  Image,
  Square,
  GripVertical,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { CanvasElement, ElementType } from '../../types';

interface LayerPanelProps {
  elements: CanvasElement[];
  selectedElementId: string | null;
  onSelectElement: (id: string | null) => void;
  onUpdateElement: (id: string, updates: Partial<CanvasElement>) => void;
  onDeleteElement: (id: string) => void;
  onDuplicateElement: (id: string) => void;
  onMoveLayerUp: (id: string) => void;
  onMoveLayerDown: (id: string) => void;
  onMoveLayerToTop: (id: string) => void;
  onMoveLayerToBottom: (id: string) => void;
}

const ElementIcon: React.FC<{ type: ElementType }> = ({ type }) => {
  const iconClass = 'w-4 h-4';
  switch (type) {
    case 'text':
      return <Type className={iconClass} />;
    case 'image':
      return <Image className={iconClass} />;
    case 'button':
      return <Square className={iconClass} />;
    default:
      return <Square className={iconClass} />;
  }
};

export const LayerPanel: React.FC<LayerPanelProps> = ({
  elements,
  selectedElementId,
  onSelectElement,
  onUpdateElement,
  onDeleteElement,
  onDuplicateElement,
  onMoveLayerUp,
  onMoveLayerDown,
  onMoveLayerToTop,
  onMoveLayerToBottom,
}) => {
  // Sort elements by z-index (highest first for display)
  const sortedElements = [...elements].sort((a, b) => b.zIndex - a.zIndex);

  const ActionButton: React.FC<{
    icon: React.ReactNode;
    label: string;
    onClick: (e: React.MouseEvent) => void;
    disabled?: boolean;
    className?: string;
  }> = ({ icon, label, onClick, disabled, className = '' }) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onClick(e);
            }}
            disabled={disabled}
            className={`w-6 h-6 ${className}`}
          >
            {icon}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top">
          <p>{label}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  if (elements.length === 0) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-4">
          <div className="flex items-center gap-2 text-slate-900">
            <div className="rounded-xl bg-slate-900 p-2 text-white">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-sm font-semibold">Layers</span>
              <span className="text-xs text-slate-500">Organize your hero stack</span>
            </div>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center p-6 text-center">
          <div className="max-w-[220px]">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-slate-400">
              <Layers className="h-7 w-7" />
            </div>
            <p className="text-base font-medium text-slate-800">No elements yet</p>
            <p className="mt-2 text-sm text-slate-500">
              Use the toolbar to add text, buttons, or images and they will appear here.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-slate-900 p-2 text-white">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-sm font-semibold text-slate-900">Layers</span>
              <span className="text-xs text-slate-500">Top item shows in front</span>
            </div>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-600 shadow-sm">{elements.length} items</span>
        </div>
      </div>

      {/* Layer List */}
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-2 p-3">
          {sortedElements.map((element, index) => {
            const isSelected = element.id === selectedElementId;

            return (
              <div
                key={element.id}
                onClick={() => onSelectElement(element.id)}
                className={`
                  group flex items-center gap-3 rounded-2xl border px-3 py-2.5 cursor-pointer
                  transition-all duration-150
                  ${isSelected ? 'border-blue-200 bg-blue-50 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}
                  ${!element.visible ? 'opacity-50' : ''}
                `}
              >
                {/* Drag Handle (visual only for now) */}
                <GripVertical className="h-4 w-4 cursor-grab text-slate-400" />

                {/* Element Icon */}
                <div
                  className={`
                    w-8 h-8 rounded flex items-center justify-center
                    ${isSelected ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}
                  `}
                >
                  <ElementIcon type={element.type} />
                </div>

                {/* Element Name */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{element.name}</p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <p className="text-xs capitalize text-slate-500">{element.type}</p>
                    {element.locked && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                        Locked
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick Actions - Visible on hover or when selected */}
                <div
                  className={`
                    flex items-center gap-0.5 rounded-xl bg-white/80 p-0.5 shadow-sm transition-opacity
                    ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}
                  `}
                >
                  {/* Visibility Toggle */}
                  <ActionButton
                    icon={
                      element.visible ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )
                    }
                    label={element.visible ? 'Hide' : 'Show'}
                    onClick={() =>
                      onUpdateElement(element.id, { visible: !element.visible })
                    }
                  />

                  {/* Lock Toggle */}
                  <ActionButton
                    icon={
                      element.locked ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5" />
                      )
                    }
                    label={element.locked ? 'Unlock' : 'Lock'}
                    onClick={() =>
                      onUpdateElement(element.id, { locked: !element.locked })
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      {/* Layer Actions (shown when element is selected) */}
      {selectedElementId && (
        <div className="border-t border-slate-200 bg-slate-50/80 p-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-slate-500">Layer Actions</p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1.5">
              <ActionButton
                icon={<ChevronsUp className="w-4 h-4" />}
                label="Bring to Front"
                onClick={() => onMoveLayerToTop(selectedElementId)}
                disabled={
                  sortedElements[0]?.id === selectedElementId
                }
              />
              <ActionButton
                icon={<ChevronUp className="w-4 h-4" />}
                label="Bring Forward"
                onClick={() => onMoveLayerUp(selectedElementId)}
                disabled={
                  sortedElements[0]?.id === selectedElementId
                }
              />
              <ActionButton
                icon={<ChevronDown className="w-4 h-4" />}
                label="Send Backward"
                onClick={() => onMoveLayerDown(selectedElementId)}
                disabled={
                  sortedElements[sortedElements.length - 1]?.id === selectedElementId
                }
              />
              <ActionButton
                icon={<ChevronsDown className="w-4 h-4" />}
                label="Send to Back"
                onClick={() => onMoveLayerToBottom(selectedElementId)}
                disabled={
                  sortedElements[sortedElements.length - 1]?.id === selectedElementId
                }
              />
            </div>
            <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1.5">
              <ActionButton
                icon={<Copy className="w-4 h-4" />}
                label="Duplicate"
                onClick={() => onDuplicateElement(selectedElementId)}
              />
              <ActionButton
                icon={<Trash2 className="w-4 h-4" />}
                label="Delete"
                onClick={() => onDeleteElement(selectedElementId)}
                className="text-red-500 hover:text-red-600 hover:bg-red-50"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LayerPanel;
