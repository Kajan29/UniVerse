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
      <div className="h-full flex flex-col">
        <div className="flex items-center gap-2 p-3 border-b bg-gray-50">
          <Layers className="w-4 h-4" />
          <span className="font-medium text-sm">Layers</span>
        </div>
        <div className="flex-1 flex items-center justify-center text-center p-4">
          <p className="text-sm text-muted-foreground">
            No elements yet.
            <br />
            Add elements using the toolbar.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b bg-gray-50">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4" />
          <span className="font-medium text-sm">Layers</span>
        </div>
        <span className="text-xs text-muted-foreground">{elements.length} items</span>
      </div>

      {/* Layer List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {sortedElements.map((element, index) => {
            const isSelected = element.id === selectedElementId;
            const isFirst = index === 0;
            const isLast = index === sortedElements.length - 1;

            return (
              <div
                key={element.id}
                onClick={() => onSelectElement(element.id)}
                className={`
                  group flex items-center gap-2 p-2 rounded-lg cursor-pointer
                  transition-all duration-150
                  ${isSelected ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50 border border-transparent'}
                  ${!element.visible ? 'opacity-50' : ''}
                `}
              >
                {/* Drag Handle (visual only for now) */}
                <GripVertical className="w-4 h-4 text-gray-400 cursor-grab" />

                {/* Element Icon */}
                <div
                  className={`
                    w-8 h-8 rounded flex items-center justify-center
                    ${isSelected ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'}
                  `}
                >
                  <ElementIcon type={element.type} />
                </div>

                {/* Element Name */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{element.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{element.type}</p>
                </div>

                {/* Quick Actions - Visible on hover or when selected */}
                <div
                  className={`
                    flex items-center gap-0.5 transition-opacity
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
        <div className="border-t p-2 bg-gray-50">
          <p className="text-xs font-medium text-gray-500 mb-2">Layer Actions</p>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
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
            <div className="flex items-center gap-1">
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
