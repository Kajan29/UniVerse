/**
 * useCanvasState - Main state management hook for the Hero Builder
 *
 * Provides complete state management for canvas elements including:
 * - Adding, updating, deleting elements
 * - Layer management (z-index reordering)
 * - Selection management
 * - Canvas background and dimensions
 */

import { useCallback, useMemo, useState } from 'react';
import {
  CanvasElement,
  ElementType,
  HeroLayoutState,
  EditorState,
  PreviewMode,
  createCanvasElement,
  createDefaultLayoutState,
  DEFAULT_CANVAS_DIMENSIONS,
} from '../types';
import { useCanvasHistory } from './useCanvasHistory';

interface UseCanvasStateReturn {
  /** Current editor state */
  editorState: EditorState;
  /** Current layout state (from history) */
  layoutState: HeroLayoutState;
  /** Currently selected element */
  selectedElement: CanvasElement | null;
  /** Sorted elements by z-index */
  sortedElements: CanvasElement[];

  // Element operations
  addElement: (type: ElementType, overrides?: Partial<CanvasElement>) => CanvasElement;
  updateElement: (id: string, updates: Partial<CanvasElement>) => void;
  deleteElement: (id: string) => void;
  duplicateElement: (id: string) => CanvasElement | null;
  selectElement: (id: string | null) => void;

  // Layer operations
  moveLayerUp: (id: string) => void;
  moveLayerDown: (id: string) => void;
  moveLayerToTop: (id: string) => void;
  moveLayerToBottom: (id: string) => void;

  // Canvas operations
  setCanvasBackground: (color: string) => void;
  setCanvasBackgroundImage: (url: string | undefined) => void;
  setGridSize: (size: number) => void;
  setLayoutName: (name: string) => void;

  // Editor operations
  setPreviewMode: (mode: PreviewMode) => void;
  togglePreview: () => void;
  setZoom: (zoom: number) => void;
  toggleGrid: () => void;
  toggleSnapToGrid: () => void;

  // History operations
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;

  // Import/Export
  exportLayout: () => HeroLayoutState;
  importLayout: (layout: HeroLayoutState) => void;
  clearCanvas: () => void;
}

export function useCanvasState(initialLayout?: HeroLayoutState): UseCanvasStateReturn {
  // Initialize history with provided or default layout
  const {
    state: layoutState,
    pushState,
    canUndo,
    canRedo,
    undo,
    redo,
    resetTo,
  } = useCanvasHistory(initialLayout || createDefaultLayoutState());

  // Local editor state (not part of history)
  const [editorState, setEditorState] = useState<Omit<EditorState, 'layout'>>({
    selectedElementId: null,
    previewMode: 'desktop',
    isPreviewActive: false,
    zoom: 1,
    showGrid: true,
    snapToGrid: true,
  });

  // Compute selected element from current state
  const selectedElement = useMemo(() => {
    if (!editorState.selectedElementId) return null;
    return layoutState.elements.find((el) => el.id === editorState.selectedElementId) || null;
  }, [layoutState.elements, editorState.selectedElementId]);

  // Elements sorted by z-index for rendering
  const sortedElements = useMemo(() => {
    return [...layoutState.elements].sort((a, b) => a.zIndex - b.zIndex);
  }, [layoutState.elements]);

  // ===== Element Operations =====

  const addElement = useCallback(
    (type: ElementType, overrides: Partial<CanvasElement> = {}): CanvasElement => {
      const maxZIndex = layoutState.elements.reduce((max, el) => Math.max(max, el.zIndex), 0);
      const newElement = createCanvasElement(type, {
        ...overrides,
        zIndex: maxZIndex + 1,
      });

      pushState(
        {
          ...layoutState,
          elements: [...layoutState.elements, newElement],
        },
        `Add ${type}`
      );

      // Auto-select new element
      setEditorState((prev) => ({ ...prev, selectedElementId: newElement.id }));

      return newElement;
    },
    [layoutState, pushState]
  );

  const updateElement = useCallback(
    (id: string, updates: Partial<CanvasElement>) => {
      const newElements = layoutState.elements.map((el) =>
        el.id === id ? { ...el, ...updates } : el
      );

      pushState(
        {
          ...layoutState,
          elements: newElements,
        },
        'Update element'
      );
    },
    [layoutState, pushState]
  );

  const deleteElement = useCallback(
    (id: string) => {
      pushState(
        {
          ...layoutState,
          elements: layoutState.elements.filter((el) => el.id !== id),
        },
        'Delete element'
      );

      // Deselect if deleted
      if (editorState.selectedElementId === id) {
        setEditorState((prev) => ({ ...prev, selectedElementId: null }));
      }
    },
    [layoutState, pushState, editorState.selectedElementId]
  );

  const duplicateElement = useCallback(
    (id: string): CanvasElement | null => {
      const element = layoutState.elements.find((el) => el.id === id);
      if (!element) return null;

      const maxZIndex = layoutState.elements.reduce((max, el) => Math.max(max, el.zIndex), 0);
      const newElement = createCanvasElement(element.type, {
        ...element,
        id: undefined, // Will generate new ID
        name: `${element.name} (copy)`,
        x: element.x + 20,
        y: element.y + 20,
        zIndex: maxZIndex + 1,
      });

      pushState(
        {
          ...layoutState,
          elements: [...layoutState.elements, newElement],
        },
        'Duplicate element'
      );

      setEditorState((prev) => ({ ...prev, selectedElementId: newElement.id }));

      return newElement;
    },
    [layoutState, pushState]
  );

  const selectElement = useCallback((id: string | null) => {
    setEditorState((prev) => ({ ...prev, selectedElementId: id }));
  }, []);

  // ===== Layer Operations =====

  const reorderZ = useCallback(
    (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => {
      const sorted = [...layoutState.elements].sort((a, b) => a.zIndex - b.zIndex);
      const index = sorted.findIndex((el) => el.id === id);
      if (index === -1) return;

      let newIndex: number;
      switch (direction) {
        case 'up':
          newIndex = Math.min(index + 1, sorted.length - 1);
          break;
        case 'down':
          newIndex = Math.max(index - 1, 0);
          break;
        case 'top':
          newIndex = sorted.length - 1;
          break;
        case 'bottom':
          newIndex = 0;
          break;
      }

      if (newIndex === index) return;

      // Swap positions
      const item = sorted.splice(index, 1)[0];
      sorted.splice(newIndex, 0, item);

      // Reassign z-indices
      const newElements = sorted.map((el, i) => ({ ...el, zIndex: i }));

      pushState(
        {
          ...layoutState,
          elements: newElements,
        },
        `Move layer ${direction}`
      );
    },
    [layoutState, pushState]
  );

  const moveLayerUp = useCallback((id: string) => reorderZ(id, 'up'), [reorderZ]);
  const moveLayerDown = useCallback((id: string) => reorderZ(id, 'down'), [reorderZ]);
  const moveLayerToTop = useCallback((id: string) => reorderZ(id, 'top'), [reorderZ]);
  const moveLayerToBottom = useCallback((id: string) => reorderZ(id, 'bottom'), [reorderZ]);

  // ===== Canvas Operations =====

  const setCanvasBackground = useCallback(
    (color: string) => {
      pushState({ ...layoutState, backgroundColor: color }, 'Change background color');
    },
    [layoutState, pushState]
  );

  const setCanvasBackgroundImage = useCallback(
    (url: string | undefined) => {
      pushState({ ...layoutState, backgroundImage: url }, 'Change background image');
    },
    [layoutState, pushState]
  );

  const setGridSize = useCallback(
    (size: number) => {
      pushState({ ...layoutState, gridSize: size }, 'Change grid size');
    },
    [layoutState, pushState]
  );

  const setLayoutName = useCallback(
    (name: string) => {
      pushState({ ...layoutState, name }, 'Rename layout');
    },
    [layoutState, pushState]
  );

  // ===== Editor Operations =====

  const setPreviewMode = useCallback((mode: PreviewMode) => {
    const dims = DEFAULT_CANVAS_DIMENSIONS[mode];
    setEditorState((prev) => ({ ...prev, previewMode: mode }));
    // Note: We don't change the actual canvas dimensions, just the preview viewport
  }, []);

  const togglePreview = useCallback(() => {
    setEditorState((prev) => ({
      ...prev,
      isPreviewActive: !prev.isPreviewActive,
      selectedElementId: prev.isPreviewActive ? prev.selectedElementId : null,
    }));
  }, []);

  const setZoom = useCallback((zoom: number) => {
    setEditorState((prev) => ({ ...prev, zoom: Math.max(0.25, Math.min(3, zoom)) }));
  }, []);

  const toggleGrid = useCallback(() => {
    setEditorState((prev) => ({ ...prev, showGrid: !prev.showGrid }));
  }, []);

  const toggleSnapToGrid = useCallback(() => {
    setEditorState((prev) => ({ ...prev, snapToGrid: !prev.snapToGrid }));
  }, []);

  // ===== Import/Export =====

  const exportLayout = useCallback((): HeroLayoutState => {
    return { ...layoutState };
  }, [layoutState]);

  const importLayout = useCallback(
    (layout: HeroLayoutState) => {
      resetTo(layout);
      setEditorState((prev) => ({ ...prev, selectedElementId: null }));
    },
    [resetTo]
  );

  const clearCanvas = useCallback(() => {
    const clearedLayout = createDefaultLayoutState();
    clearedLayout.name = layoutState.name; // Keep the name
    pushState(clearedLayout, 'Clear canvas');
    setEditorState((prev) => ({ ...prev, selectedElementId: null }));
  }, [layoutState.name, pushState]);

  // Combine editor state with layout for full state
  const fullEditorState: EditorState = {
    ...editorState,
    layout: layoutState,
  };

  return {
    editorState: fullEditorState,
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
  };
}
