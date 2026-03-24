/**
 * Hero Builder Feature - Main Entry Point
 *
 * Export all public components, types, and utilities for the Hero Builder feature.
 */

// Main component
export { HeroBuilder } from './components/HeroBuilder';

// Canvas components (for advanced usage)
export { EditorCanvas, TextElement, ImageElement, ButtonElement, GridLines } from './components/Canvas';

// UI components
export { Toolbar } from './components/Toolbar';
export { LayerPanel } from './components/LayerPanel';
export { PropertiesPanel } from './components/PropertiesPanel';

// Hooks
export { useCanvasHistory, useCanvasState, useSnapToGrid, useSmartAlign } from './hooks';

// API
export { HeroLayoutApi, downloadLayoutAsJson, importLayoutFromFile, parseLayoutJson } from './services';

// Types
export type {
  ElementType,
  AnimationType,
  TextAlign,
  FontWeight,
  TextProperties,
  ImageProperties,
  ButtonProperties,
  ElementProperties,
  CanvasElement,
  PreviewMode,
  CanvasDimensions,
  HeroLayoutState,
  EditorState,
  HistoryEntry,
  HistoryState,
  SaveLayoutRequest,
  HeroLayoutResponse,
  LayoutListResponse,
  TransformAnchor,
  TransformData,
} from './types';

// Utilities
export {
  isTextProperties,
  isImageProperties,
  isButtonProperties,
  createDefaultTextProperties,
  createDefaultImageProperties,
  createDefaultButtonProperties,
  generateElementId,
  createCanvasElement,
  createDefaultLayoutState,
  createDefaultEditorState,
  DEFAULT_CANVAS_DIMENSIONS,
} from './types';
