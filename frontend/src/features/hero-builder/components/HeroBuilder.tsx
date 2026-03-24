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
import { Loader2, Trash2, FileText, Calendar } from 'lucide-react';

interface HeroBuilderProps {
  initialLayoutId?: number;
  onSaved?: (layout: HeroLayoutState) => void;
}

export const HeroBuilder: React.FC<HeroBuilderProps> = ({
  initialLayoutId,
  onSaved,
}) => {
  const { toast } = useToast();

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
      const layout = await HeroLayoutApi.getLayout(id);
      importLayout(layout);
      setHasUnsavedChanges(false);
      toast({
        title: 'Layout Loaded',
        description: `"${layout.name}" has been loaded successfully.`,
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

  // Save layout
  const handleSave = async () => {
    if (!layoutState.name || layoutState.name === 'Untitled Layout') {
      setNewLayoutName(layoutState.name);
      setShowNameDialog(true);
      return;
    }

    setIsSaving(true);
    try {
      const savedLayout = await HeroLayoutApi.saveLayout(layoutState);
      const updatedLayout = { ...layoutState, id: savedLayout.id };
      importLayout(updatedLayout);
      setHasUnsavedChanges(false);
      onSaved?.(updatedLayout);
      toast({
        title: 'Saved',
        description: `"${layoutState.name}" has been saved successfully.`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save layout. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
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
    setShowLoadDialog(false);
    setHasUnsavedChanges(false);
    toast({
      title: 'Layout Loaded',
      description: `"${layout.name}" has been loaded.`,
    });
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
    <div className="h-screen flex flex-col bg-gray-100">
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
        onLoad={handleOpenLoadDialog}
        onExport={handleExport}
        onImport={handleImport}
        onClear={handleClear}
        isSaving={isSaving}
        hasUnsavedChanges={hasUnsavedChanges}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Layer Panel (Left Sidebar) */}
        <div className="w-64 bg-white border-r flex-shrink-0">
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

        {/* Canvas (Center) */}
        <div className="flex-1 overflow-auto">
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
        <div className="w-80 flex-shrink-0">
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
                        {layout.createdByAdminName && (
                          <span>by {layout.createdByAdminName}</span>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => handleDeleteSavedLayout(layout.id, e)}
                      className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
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
