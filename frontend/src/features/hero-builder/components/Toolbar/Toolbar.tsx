/**
 * Toolbar - Main toolbar for the Hero Builder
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
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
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
  onAddElement: (type: ElementType) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  isPreviewActive: boolean;
  previewMode: PreviewMode;
  onTogglePreview: () => void;
  onSetPreviewMode: (mode: PreviewMode) => void;
  showGrid: boolean;
  snapToGrid: boolean;
  onToggleGrid: () => void;
  onToggleSnap: () => void;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onSave: () => void;
  onSubmitForApproval?: () => void;
  onLoad: () => void;
  onExport: () => void;
  onImport: () => void;
  onClear: () => void;
  isSaving?: boolean;
  isSubmittingForApproval?: boolean;
  hasUnsavedChanges?: boolean;
  submissionStatus?: string;
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  onToggleLeftSidebar: () => void;
  onToggleRightSidebar: () => void;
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
  onSubmitForApproval,
  onLoad,
  onExport,
  onImport,
  onClear,
  isSaving = false,
  isSubmittingForApproval = false,
  hasUnsavedChanges = false,
  submissionStatus,
  leftSidebarOpen,
  rightSidebarOpen,
  onToggleLeftSidebar,
  onToggleRightSidebar,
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
            className={`h-10 w-10 rounded-xl ${active ? 'bg-blue-100 text-blue-700 hover:bg-blue-100' : 'text-slate-700'}`}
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
    <div className="border-b border-slate-200 bg-white/90 px-3 py-3 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/75">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-2 py-1.5">
          <ToolbarButton
            icon={leftSidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            label={leftSidebarOpen ? 'Hide Layers Panel' : 'Show Layers Panel'}
            onClick={onToggleLeftSidebar}
            active={leftSidebarOpen}
          />
          <ToolbarButton
            icon={rightSidebarOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
            label={rightSidebarOpen ? 'Hide Properties Panel' : 'Show Properties Panel'}
            onClick={onToggleRightSidebar}
            active={rightSidebarOpen}
          />
        </div>

        <Separator orientation="vertical" className="hidden h-6 md:block" />

        <DropdownMenu open={showAddMenu} onOpenChange={setShowAddMenu}>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-11 rounded-2xl border-slate-200 px-4 text-sm font-semibold">
              <Plus className="mr-2 h-4 w-4" />
              Add Element
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="rounded-xl">
            <DropdownMenuItem onClick={() => { onAddElement('text'); setShowAddMenu(false); }}>
              <Type className="mr-2 h-4 w-4" />
              Text
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => { onAddElement('image'); setShowAddMenu(false); }}>
              <Image className="mr-2 h-4 w-4" />
              Image
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => { onAddElement('button'); setShowAddMenu(false); }}>
              <Square className="mr-2 h-4 w-4" />
              Button
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1.5">
          <ToolbarButton icon={<Undo2 className="h-4 w-4" />} label="Undo (Ctrl+Z)" onClick={onUndo} disabled={!canUndo} />
          <ToolbarButton icon={<Redo2 className="h-4 w-4" />} label="Redo (Ctrl+Y)" onClick={onRedo} disabled={!canRedo} />
        </div>

        <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1.5">
          <ToolbarButton icon={<Grid3X3 className="h-4 w-4" />} label={showGrid ? 'Hide Grid' : 'Show Grid'} onClick={onToggleGrid} active={showGrid} />
          <ToolbarButton icon={<Magnet className="h-4 w-4" />} label={snapToGrid ? 'Disable Snap' : 'Enable Snap'} onClick={onToggleSnap} active={snapToGrid} />
        </div>

        <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1.5">
          <ToolbarButton icon={<ZoomOut className="h-4 w-4" />} label="Zoom Out" onClick={onZoomOut} disabled={zoom <= 0.25} />
          <Button variant="ghost" size="sm" onClick={onZoomReset} className="h-10 min-w-16 rounded-xl px-3 font-mono text-xs text-slate-700">
            {Math.round(zoom * 100)}%
          </Button>
          <ToolbarButton icon={<ZoomIn className="h-4 w-4" />} label="Zoom In" onClick={onZoomIn} disabled={zoom >= 3} />
        </div>

        <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1.5">
          <ToolbarButton
            icon={isPreviewActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            label={isPreviewActive ? 'Exit Preview' : 'Preview'}
            onClick={onTogglePreview}
            active={isPreviewActive}
          />
          {isPreviewActive && (
            <>
              <ToolbarButton icon={<Monitor className="h-4 w-4" />} label="Desktop Preview" onClick={() => onSetPreviewMode('desktop')} active={previewMode === 'desktop'} />
              <ToolbarButton icon={<Tablet className="h-4 w-4" />} label="Tablet Preview" onClick={() => onSetPreviewMode('tablet')} active={previewMode === 'tablet'} />
              <ToolbarButton icon={<Smartphone className="h-4 w-4" />} label="Mobile Preview" onClick={() => onSetPreviewMode('mobile')} active={previewMode === 'mobile'} />
            </>
          )}
        </div>

        <div className="hidden min-w-8 flex-1 lg:block" />

        {hasUnsavedChanges && (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
            Unsaved changes
          </span>
        )}

        {submissionStatus && (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            {submissionStatus}
          </span>
        )}

        <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1.5">
          <ToolbarButton icon={<Upload className="h-4 w-4" />} label="Import Layout" onClick={onImport} />
          <ToolbarButton icon={<Download className="h-4 w-4" />} label="Export Layout" onClick={onExport} />
          <ToolbarButton icon={<FolderOpen className="h-4 w-4" />} label="Load Saved Layout" onClick={onLoad} />
        </div>

        <Button
          variant="default"
          size="sm"
          onClick={onSave}
          disabled={isSaving}
          className="h-11 rounded-2xl px-5 text-sm font-semibold"
        >
          <Save className="mr-2 h-4 w-4" />
          {isSaving ? 'Saving...' : 'Save'}
        </Button>

        {onSubmitForApproval && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onSubmitForApproval}
            disabled={isSaving || isSubmittingForApproval}
            className="h-11 rounded-2xl px-5 text-sm font-semibold"
          >
            <Upload className="mr-2 h-4 w-4" />
            {isSubmittingForApproval ? 'Submitting...' : 'Submit for Approval'}
          </Button>
        )}

        <ToolbarButton icon={<Trash2 className="h-4 w-4" />} label="Clear Canvas" onClick={onClear} variant="ghost" />
      </div>
    </div>
  );
};

export default Toolbar;
