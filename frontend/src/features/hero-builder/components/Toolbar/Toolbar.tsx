/**
 * Toolbar - Main toolbar for the Hero Builder
 *
 * Provides buttons for:
 * - Adding elements (text, image, button)
 * - Undo/Redo
 * - Preview mode toggle
 * - Responsive preview switching
 * - Grid and snap controls
 * - Zoom controls
 * - Save/Load operations
 */

import React, { useState } from 'react';
import {
  Type,
  Image,
  Square,
  Undo2,
  Redo2,
  Eye,
  EyeOff,
  Grid3X3,
  Magnet,
  Save,
  FolderOpen,
  Monitor,
  Tablet,
  Smartphone,
  ZoomIn,
  ZoomOut,
  Trash2,
  Plus,
  Download,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ElementType, PreviewMode } from '../../types';

interface ToolbarProps {
  // Element operations
  onAddElement: (type: ElementType) => void;

  // History
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;

  // Preview
  isPreviewActive: boolean;
  previewMode: PreviewMode;
  onTogglePreview: () => void;
  onSetPreviewMode: (mode: PreviewMode) => void;

  // Grid & Snap
  showGrid: boolean;
  snapToGrid: boolean;
  onToggleGrid: () => void;
  onToggleSnap: () => void;

  // Zoom
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;

  // Save/Load
  onSave: () => void;
  onLoad: () => void;
  onExport: () => void;
  onImport: () => void;
  onClear: () => void;

  // State
  isSaving?: boolean;
  hasUnsavedChanges?: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  onAddElement,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isPreviewActive,
  previewMode,
  onTogglePreview,
  onSetPreviewMode,
  showGrid,
  snapToGrid,
  onToggleGrid,
  onToggleSnap,
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onSave,
  onLoad,
  onExport,
  onImport,
  onClear,
  isSaving = false,
  hasUnsavedChanges = false,
}) => {
  const [showAddMenu, setShowAddMenu] = useState(false);

  const ToolbarButton: React.FC<{
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
    disabled?: boolean;
    active?: boolean;
    variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost';
  }> = ({ icon, label, onClick, disabled, active, variant = 'ghost' }) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={active ? 'secondary' : variant}
            size="icon"
            onClick={onClick}
            disabled={disabled}
            className={`w-9 h-9 ${active ? 'bg-blue-100 text-blue-600' : ''}`}
          >
            {icon}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{label}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  return (
    <div className="flex items-center gap-1 p-2 bg-white border-b shadow-sm">
      {/* Add Elements */}
      <DropdownMenu open={showAddMenu} onOpenChange={setShowAddMenu}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Plus className="w-4 h-4" />
            Add Element
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem
            onClick={() => {
              onAddElement('text');
              setShowAddMenu(false);
            }}
          >
            <Type className="w-4 h-4 mr-2" />
            Text
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              onAddElement('image');
              setShowAddMenu(false);
            }}
          >
            <Image className="w-4 h-4 mr-2" />
            Image
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              onAddElement('button');
              setShowAddMenu(false);
            }}
          >
            <Square className="w-4 h-4 mr-2" />
            Button
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Separator orientation="vertical" className="h-6 mx-2" />

      {/* Undo/Redo */}
      <ToolbarButton
        icon={<Undo2 className="w-4 h-4" />}
        label="Undo (Ctrl+Z)"
        onClick={onUndo}
        disabled={!canUndo}
      />
      <ToolbarButton
        icon={<Redo2 className="w-4 h-4" />}
        label="Redo (Ctrl+Y)"
        onClick={onRedo}
        disabled={!canRedo}
      />

      <Separator orientation="vertical" className="h-6 mx-2" />

      {/* Grid & Snap */}
      <ToolbarButton
        icon={<Grid3X3 className="w-4 h-4" />}
        label={showGrid ? 'Hide Grid' : 'Show Grid'}
        onClick={onToggleGrid}
        active={showGrid}
      />
      <ToolbarButton
        icon={<Magnet className="w-4 h-4" />}
        label={snapToGrid ? 'Disable Snap' : 'Enable Snap'}
        onClick={onToggleSnap}
        active={snapToGrid}
      />

      <Separator orientation="vertical" className="h-6 mx-2" />

      {/* Zoom Controls */}
      <ToolbarButton
        icon={<ZoomOut className="w-4 h-4" />}
        label="Zoom Out"
        onClick={onZoomOut}
        disabled={zoom <= 0.25}
      />
      <Button
        variant="ghost"
        size="sm"
        onClick={onZoomReset}
        className="w-16 text-xs font-mono"
      >
        {Math.round(zoom * 100)}%
      </Button>
      <ToolbarButton
        icon={<ZoomIn className="w-4 h-4" />}
        label="Zoom In"
        onClick={onZoomIn}
        disabled={zoom >= 3}
      />

      <Separator orientation="vertical" className="h-6 mx-2" />

      {/* Preview Mode */}
      <ToolbarButton
        icon={isPreviewActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        label={isPreviewActive ? 'Exit Preview' : 'Preview'}
        onClick={onTogglePreview}
        active={isPreviewActive}
      />

      {/* Device Preview Selectors */}
      {isPreviewActive && (
        <>
          <ToolbarButton
            icon={<Monitor className="w-4 h-4" />}
            label="Desktop Preview"
            onClick={() => onSetPreviewMode('desktop')}
            active={previewMode === 'desktop'}
          />
          <ToolbarButton
            icon={<Tablet className="w-4 h-4" />}
            label="Tablet Preview"
            onClick={() => onSetPreviewMode('tablet')}
            active={previewMode === 'tablet'}
          />
          <ToolbarButton
            icon={<Smartphone className="w-4 h-4" />}
            label="Mobile Preview"
            onClick={() => onSetPreviewMode('mobile')}
            active={previewMode === 'mobile'}
          />
        </>
      )}

      <div className="flex-1" />

      {/* Save Status Indicator */}
      {hasUnsavedChanges && (
        <span className="text-xs text-amber-600 mr-2">Unsaved changes</span>
      )}

      {/* File Operations */}
      <ToolbarButton
        icon={<Upload className="w-4 h-4" />}
        label="Import Layout"
        onClick={onImport}
      />
      <ToolbarButton
        icon={<Download className="w-4 h-4" />}
        label="Export Layout"
        onClick={onExport}
      />

      <Separator orientation="vertical" className="h-6 mx-2" />

      <ToolbarButton
        icon={<FolderOpen className="w-4 h-4" />}
        label="Load Saved Layout"
        onClick={onLoad}
      />
      <Button
        variant="default"
        size="sm"
        onClick={onSave}
        disabled={isSaving}
        className="gap-2"
      >
        <Save className="w-4 h-4" />
        {isSaving ? 'Saving...' : 'Save'}
      </Button>

      <Separator orientation="vertical" className="h-6 mx-2" />

      <ToolbarButton
        icon={<Trash2 className="w-4 h-4" />}
        label="Clear Canvas"
        onClick={onClear}
        variant="ghost"
      />
    </div>
  );
};

export default Toolbar;
