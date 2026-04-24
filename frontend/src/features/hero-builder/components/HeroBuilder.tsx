/**
 * HeroBuilder - Main Hero Image Customization Builder Component
 *
 * This is the main page component that brings together all the sub-components:
 * - EditorCanvas: Main editing surface
 * - Toolbar: Actions and controls
 * - LayerPanel: Layer management
 * - PropertiesPanel: Element property editing
 *
 * Features:
 * - Drag and drop element positioning
 * - Element resizing and rotation
 * - Undo/Redo functionality
 * - Responsive preview modes
 * - Save/Load layouts from backend
 * - Export/Import as JSON
 */

import React, { useCallback, useEffect, useState } from 'react';
import { useCanvasState } from '../hooks';
import { EditorCanvas } from '../components/Canvas';
import { Toolbar } from '../components/Toolbar';
import { LayerPanel } from '../components/LayerPanel';
import { PropertiesPanel } from '../components/PropertiesPanel';
import {
  HeroLayoutApi,
  downloadLayoutAsJson,
  importLayoutFromFile,
} from '../services';
import { HeroLayoutState, HeroLayoutResponse, ElementProperties } from '../types';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Trash2, FileText, Calendar, PanelLeftOpen, PanelRightOpen, MonitorPlay } from 'lucide-react';

interface HeroBuilderProps {
  initialLayoutId?: number;
  onSaved?: (layout: HeroLayoutState) => void;
}

export const HeroBuilder: React.FC<HeroBuilderProps> = ({
  initialLayoutId,
  onSaved,
}) => {
  const { toast } = useToast();
  const { isAdmin } = useAuth();

  // Main canvas state management
  const {
    editorState,
    layoutState,
    selectedElement,
    sortedElements,
    addElement,
    updateElement,
    deleteElement,
    duplicateElement,
    selectElement,
    moveLayerUp,
    moveLayerDown,
    moveLayerToTop,
    moveLayerToBottom,
    setCanvasBackground,
    setCanvasBackgroundImage,
    setGridSize,
    setLayoutName,
    setPreviewMode,
    togglePreview,
    setZoom,
    toggleGrid,
    toggleSnapToGrid,
    canUndo,
    canRedo,
    undo,
    redo,
    exportLayout,
    importLayout,
    clearCanvas,
  } = useCanvasState();

  // UI state
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [showNameDialog, setShowNameDialog] = useState(false);
  const [savedLayouts, setSavedLayouts] = useState<HeroLayoutResponse[]>([]);
  const [newLayoutName, setNewLayoutName] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSubmittingForApproval, setIsSubmittingForApproval] = useState(false);
  const [currentLayoutMeta, setCurrentLayoutMeta] = useState<HeroLayoutResponse | null>(null);
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);

  // Track unsaved changes
  useEffect(() => {
    setHasUnsavedChanges(true);
  }, [layoutState]);

  // Load initial layout if ID provided
  useEffect(() => {
    if (initialLayoutId) {
      loadLayoutById(initialLayoutId);
    }
  }, [initialLayoutId]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Undo: Ctrl/Cmd + Z
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo) undo();
      }

      // Redo: Ctrl/Cmd + Y or Ctrl/Cmd + Shift + Z
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        if (canRedo) redo();
      }

      // Save: Ctrl/Cmd + S
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }

      // Delete: Delete or Backspace
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElement) {
        // Only delete if not focused on an input
        if (document.activeElement?.tagName !== 'INPUT' &&
            document.activeElement?.tagName !== 'TEXTAREA') {
          e.preventDefault();
          deleteElement(selectedElement.id);
        }
      }

      // Escape: Deselect
      if (e.key === 'Escape') {
        selectElement(null);
      }

      // Duplicate: Ctrl/Cmd + D
      if ((e.ctrlKey || e.metaKey) && e.key === 'd' && selectedElement) {
        e.preventDefault();
        duplicateElement(selectedElement.id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, canRedo, undo, redo, selectedElement, deleteElement, selectElement, duplicateElement]);

  // Load a specific layout by ID
  const loadLayoutById = async (id: number) => {
    setIsLoading(true);
    try {
      const layoutRecord = await HeroLayoutApi.getLayoutRecord(id);
      const layout = await HeroLayoutApi.getLayout(id);
      importLayout(layout);
      setCurrentLayoutMeta(layoutRecord);
      setHasUnsavedChanges(false);
      toast({
        title: 'Layout Loaded',
        description: `"${layoutRecord.name}" has been loaded successfully.`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load layout. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch saved layouts for the load dialog
  const fetchSavedLayouts = async () => {
    try {
      const response = await HeroLayoutApi.getAllLayouts();
      setSavedLayouts(response.layouts);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch saved layouts.',
        variant: 'destructive',
      });
    }
  };

  const saveCurrentLayout = async (): Promise<HeroLayoutResponse | null> => {
    if (!layoutState.name || layoutState.name === 'Untitled Layout') {
      setNewLayoutName(layoutState.name);
      setShowNameDialog(true);
      return null;
    }

    setIsSaving(true);
    try {
      const savedLayout = await HeroLayoutApi.saveLayout(layoutState);
      const updatedLayout = { ...layoutState, id: savedLayout.id };
      importLayout(updatedLayout);
      setCurrentLayoutMeta(savedLayout);
      setHasUnsavedChanges(false);
      onSaved?.(updatedLayout);
      toast({
        title: 'Saved',
        description: `"${layoutState.name}" has been saved successfully.`,
      });
      return savedLayout;
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save layout. Please try again.',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  // Save layout
  const handleSave = async () => {
    await saveCurrentLayout();
  };

  // Save with name dialog
  const handleSaveWithName = async () => {
    if (!newLayoutName.trim()) return;
    setLayoutName(newLayoutName.trim());
    setShowNameDialog(false);
    // Small delay to ensure state is updated
    setTimeout(handleSave, 100);
  };

  // Open load dialog
  const handleOpenLoadDialog = () => {
    fetchSavedLayouts();
    setShowLoadDialog(true);
  };

  // Load selected layout
  const handleLoadLayout = (layout: HeroLayoutResponse) => {
    const parsed = JSON.parse(layout.layoutJson) as HeroLayoutState;
    parsed.id = layout.id;
    parsed.createdAt = layout.createdAt;
    parsed.updatedAt = layout.updatedAt;
    importLayout(parsed);
    setCurrentLayoutMeta(layout);
    setShowLoadDialog(false);
    setHasUnsavedChanges(false);
    toast({
      title: 'Layout Loaded',
      description: `"${layout.name}" has been loaded.`,
    });
  };

  const handlePreviewLayout = (layoutId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(`/?previewHeroId=${layoutId}`, '_blank', 'noopener,noreferrer');
  };

  const handleSubmitForApproval = async () => {
    setIsSubmittingForApproval(true);
    try {
      let savedLayout = currentLayoutMeta;
      if (!savedLayout || hasUnsavedChanges) {
        savedLayout = await saveCurrentLayout();
      }

      if (!savedLayout?.id) {
        return;
      }

      const submittedLayout = await HeroLayoutApi.submitForApproval(savedLayout.id);
      setCurrentLayoutMeta(submittedLayout);
      toast({
        title: 'Submitted',
        description: `"${submittedLayout.name}" was sent to admin for approval.`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to submit this hero image for approval.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmittingForApproval(false);
    }
  };

  // Delete saved layout
  const handleDeleteSavedLayout = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await HeroLayoutApi.deleteLayout(id);
      setSavedLayouts((prev) => prev.filter((l) => l.id !== id));
      toast({
        title: 'Deleted',
        description: 'Layout has been deleted.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete layout.',
        variant: 'destructive',
      });
    }
  };

  // Export layout as JSON file
  const handleExport = () => {
    downloadLayoutAsJson(layoutState);
    toast({
      title: 'Exported',
      description: 'Layout has been downloaded as JSON.',
    });
  };

  // Import layout from JSON file
  const handleImport = async () => {
    const imported = await importLayoutFromFile();
    if (imported) {
      importLayout(imported);
      toast({
        title: 'Imported',
        description: 'Layout has been imported successfully.',
      });
    }
  };

  // Clear canvas with confirmation
  const handleClear = () => {
    setShowClearDialog(true);
  };

  const confirmClear = () => {
    clearCanvas();
    setShowClearDialog(false);
    toast({
      title: 'Cleared',
      description: 'Canvas has been cleared.',
    });
  };

  // Update element properties
  const handleUpdateElementProperties = useCallback(
    (updates: Partial<ElementProperties>) => {
      if (!selectedElement) return;
      updateElement(selectedElement.id, {
        properties: { ...selectedElement.properties, ...updates },
      });
    },
    [selectedElement, updateElement]
  );

  // Zoom controls
  const handleZoomIn = () => setZoom(editorState.zoom + 0.1);
  const handleZoomOut = () => setZoom(editorState.zoom - 0.1);
  const handleZoomReset = () => setZoom(1);
  const creatorName = currentLayoutMeta?.createdByUserName || currentLayoutMeta?.createdByAdminName;
  const submissionStatusLabel = currentLayoutMeta
    ? currentLayoutMeta.isPublished
      ? 'Published'
      : currentLayoutMeta.approvalStatus === 'PendingApproval'
        ? 'Pending Approval'
        : currentLayoutMeta.approvalStatus
    : undefined;

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-500" />
          <p className="text-muted-foreground">Loading layout...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.92),_rgba(241,245,249,0.96)_45%,_rgba(226,232,240,1))]">
      {/* Toolbar */}
      <Toolbar
        onAddElement={addElement}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        isPreviewActive={editorState.isPreviewActive}
        previewMode={editorState.previewMode}
        onTogglePreview={togglePreview}
        onSetPreviewMode={setPreviewMode}
        showGrid={editorState.showGrid}
        snapToGrid={editorState.snapToGrid}
        onToggleGrid={toggleGrid}
        onToggleSnap={toggleSnapToGrid}
        zoom={editorState.zoom}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onZoomReset={handleZoomReset}
        onSave={handleSave}
        onSubmitForApproval={!isAdmin() ? handleSubmitForApproval : undefined}
        onLoad={handleOpenLoadDialog}
        onExport={handleExport}
        onImport={handleImport}
        onClear={handleClear}
        isSaving={isSaving}
        isSubmittingForApproval={isSubmittingForApproval}
        hasUnsavedChanges={hasUnsavedChanges}
        submissionStatus={submissionStatusLabel}
        leftSidebarOpen={leftSidebarOpen}
        rightSidebarOpen={rightSidebarOpen}
        onToggleLeftSidebar={() => setLeftSidebarOpen((prev) => !prev)}
        onToggleRightSidebar={() => setRightSidebarOpen((prev) => !prev)}
      />

      {currentLayoutMeta && (
        <div className="border-b border-slate-200 bg-white/70 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-white/60">
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span className="rounded-full bg-slate-900 px-3 py-1 font-medium text-white">
              {currentLayoutMeta.isPublished ? 'Published on homepage' : `Status: ${submissionStatusLabel}`}
            </span>
            {creatorName && <span>Created by {creatorName}</span>}
            {currentLayoutMeta.reviewedByAdminName && <span>Reviewed by {currentLayoutMeta.reviewedByAdminName}</span>}
            {currentLayoutMeta.reviewNotes && (
              <span className="text-amber-700">Admin note: {currentLayoutMeta.reviewNotes}</span>
            )}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-0 flex-1 gap-3 overflow-hidden p-3">
        {/* Layer Panel (Left Sidebar) */}
        {leftSidebarOpen ? (
          <div className="flex min-h-0 w-[300px] flex-shrink-0 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.08)] transition-all duration-300">
            <LayerPanel
              elements={sortedElements}
              selectedElementId={editorState.selectedElementId}
              onSelectElement={selectElement}
              onUpdateElement={updateElement}
              onDeleteElement={deleteElement}
              onDuplicateElement={duplicateElement}
              onMoveLayerUp={moveLayerUp}
              onMoveLayerDown={moveLayerDown}
              onMoveLayerToTop={moveLayerToTop}
              onMoveLayerToBottom={moveLayerToBottom}
            />
          </div>
        ) : (
          <div className="flex items-start">
            <button
              type="button"
              onClick={() => setLeftSidebarOpen(true)}
              className="mt-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              aria-label="Open layers panel"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Canvas (Center) */}
        <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-[2rem] border border-slate-200 bg-white/40 shadow-[0_24px_60px_rgba(15,23,42,0.08)]">
          <EditorCanvas
            width={layoutState.canvasWidth}
            height={layoutState.canvasHeight}
            backgroundColor={layoutState.backgroundColor}
            backgroundImage={layoutState.backgroundImage}
            elements={sortedElements}
            selectedElementId={editorState.selectedElementId}
            previewMode={editorState.previewMode}
            isPreviewActive={editorState.isPreviewActive}
            zoom={editorState.zoom}
            showGrid={editorState.showGrid}
            snapToGrid={editorState.snapToGrid}
            gridSize={layoutState.gridSize}
            onSelectElement={selectElement}
            onUpdateElement={updateElement}
          />
        </div>

        {/* Properties Panel (Right Sidebar) */}
        {rightSidebarOpen ? (
          <div className="flex min-h-0 w-[360px] flex-shrink-0 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.08)] transition-all duration-300">
            <PropertiesPanel
              selectedElement={selectedElement}
              canvasBackgroundColor={layoutState.backgroundColor}
              canvasBackgroundImage={layoutState.backgroundImage}
              gridSize={layoutState.gridSize}
              onUpdateElement={(updates) =>
                selectedElement && updateElement(selectedElement.id, updates)
              }
              onUpdateElementProperties={handleUpdateElementProperties}
              onSetCanvasBackground={setCanvasBackground}
              onSetCanvasBackgroundImage={setCanvasBackgroundImage}
              onSetGridSize={setGridSize}
            />
          </div>
        ) : (
          <div className="flex items-start">
            <button
              type="button"
              onClick={() => setRightSidebarOpen(true)}
              className="mt-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              aria-label="Open properties panel"
            >
              <PanelRightOpen className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Load Layout Dialog */}
      <Dialog open={showLoadDialog} onOpenChange={setShowLoadDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Load Saved Layout</DialogTitle>
            <DialogDescription>
              Select a previously saved layout to continue editing.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="h-[400px] pr-4">
            {savedLayouts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No saved layouts found.</p>
                <p className="text-sm">Create your first layout and save it!</p>
              </div>
            ) : (
              <div className="space-y-2">
                {savedLayouts.map((layout) => (
                  <div
                    key={layout.id}
                    onClick={() => handleLoadLayout(layout)}
                    className="flex items-center justify-between p-4 rounded-lg border hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div>
                      <h4 className="font-medium">{layout.name}</h4>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(layout.updatedAt).toLocaleDateString()}
                        </span>
                        {(layout.createdByUserName || layout.createdByAdminName) && (
                          <span>by {layout.createdByUserName || layout.createdByAdminName}</span>
                        )}
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {layout.isPublished ? 'Published' : layout.approvalStatus}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => handlePreviewLayout(layout.id, e)}
                        className="text-cyan-600 hover:text-cyan-700 hover:bg-cyan-50"
                        title="Preview on homepage"
                      >
                        <MonitorPlay className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => handleDeleteSavedLayout(layout.id, e)}
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Save Name Dialog */}
      <Dialog open={showNameDialog} onOpenChange={setShowNameDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Layout</DialogTitle>
            <DialogDescription>
              Enter a name for your layout.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Input
              value={newLayoutName}
              onChange={(e) => setNewLayoutName(e.target.value)}
              placeholder="Layout name..."
              onKeyDown={(e) => e.key === 'Enter' && handleSaveWithName()}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowNameDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveWithName} disabled={!newLayoutName.trim()}>
                Save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Clear Confirmation Dialog */}
      <AlertDialog open={showClearDialog} onOpenChange={setShowClearDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear Canvas?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove all elements from the canvas. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmClear} className="bg-red-500 hover:bg-red-600">
              Clear
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default HeroBuilder;
