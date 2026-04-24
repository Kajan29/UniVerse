/**
 * Hero Image Customization Builder - TypeScript Types
 *
 * This file contains all type definitions for the canvas-based hero image editor.
 * Elements can be text, images, or buttons that can be positioned, resized, and styled.
 */

// ============================================================================
// Element Types
// ============================================================================

/** Supported element types in the canvas */
export type ElementType = 'text' | 'image' | 'button';

/** Animation types for elements (optional feature) */
export type AnimationType = 'none' | 'fade' | 'slide-left' | 'slide-right' | 'slide-up' | 'slide-down' | 'scale';

/** Text alignment options */
export type TextAlign = 'left' | 'center' | 'right';

/** Font weight options */
export type FontWeight = 'normal' | 'bold';

/** Supported button icons */
export type ButtonIcon = 'none' | 'arrow-right' | 'play' | 'calendar' | 'image' | 'sparkles';

// ============================================================================
// Element Property Interfaces
// ============================================================================

/** Properties specific to text elements */
export interface TextProperties {
  content: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: FontWeight;
  color: string;
  align: TextAlign;
  lineHeight: number;
  letterSpacing: number;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
}

/** Properties specific to image elements */
export interface ImageProperties {
  src: string;
  opacity: number;
  cornerRadius: number;
  objectFit: 'cover' | 'contain' | 'fill';
}

/** Properties specific to button elements */
export interface ButtonProperties {
  label: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: FontWeight;
  textColor: string;
  backgroundColor: string;
  hoverTextColor: string;
  hoverBackgroundColor: string;
  borderRadius: number;
  borderWidth: number;
  borderColor: string;
  hoverBorderColor: string;
  paddingX: number;
  paddingY: number;
  linkUrl: string;
  openInNewTab: boolean;
  icon: ButtonIcon;
  shadowColor: string;
  shadowBlur: number;
}

/** Union type for all element properties */
export type ElementProperties = TextProperties | ImageProperties | ButtonProperties;

// ============================================================================
// Canvas Element Interface
// ============================================================================

/** Base interface for all canvas elements */
export interface CanvasElement {
  id: string;
  type: ElementType;
  name: string; // User-friendly name for layer panel
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  animation: AnimationType;
  animationDuration: number; // in milliseconds
  properties: ElementProperties;
  zIndex: number; // Layer order
}

/** Type guards for element properties */
export function isTextProperties(props: ElementProperties): props is TextProperties {
  return 'content' in props && 'fontSize' in props && 'fontFamily' in props;
}

export function isImageProperties(props: ElementProperties): props is ImageProperties {
  return 'src' in props && 'objectFit' in props;
}

export function isButtonProperties(props: ElementProperties): props is ButtonProperties {
  return 'label' in props && 'backgroundColor' in props && 'borderRadius' in props;
}

// ============================================================================
// Canvas State Interface
// ============================================================================

/** Preview mode for responsive design */
export type PreviewMode = 'desktop' | 'tablet' | 'mobile';

/** Canvas dimensions based on preview mode */
export interface CanvasDimensions {
  desktop: { width: number; height: number };
  tablet: { width: number; height: number };
  mobile: { width: number; height: number };
}

/** Main canvas state structure - sent to/from backend */
export interface HeroLayoutState {
  id?: number;
  name: string;
  elements: CanvasElement[];
  canvasWidth: number;
  canvasHeight: number;
  backgroundColor: string;
  backgroundImage?: string;
  gridSize: number; // Snap-to-grid size (0 = disabled)
  createdAt?: string;
  updatedAt?: string;
}

/** Editor state (local to frontend) */
export interface EditorState {
  layout: HeroLayoutState;
  selectedElementId: string | null;
  previewMode: PreviewMode;
  isPreviewActive: boolean;
  zoom: number;
  showGrid: boolean;
  snapToGrid: boolean;
}

// ============================================================================
// History State for Undo/Redo
// ============================================================================

/** History entry for undo/redo functionality */
export interface HistoryEntry {
  state: HeroLayoutState;
  timestamp: number;
  description: string; // Human-readable description of the action
}

/** History state management */
export interface HistoryState {
  past: HistoryEntry[];
  present: HeroLayoutState;
  future: HistoryEntry[];
}

// ============================================================================
// API Types
// ============================================================================

/** Request DTO for saving layout */
export interface SaveLayoutRequest {
  name: string;
  layoutJson: string; // Serialized HeroLayoutState
}

/** Response DTO from save/load operations */
export interface HeroLayoutResponse {
  id: number;
  name: string;
  layoutJson: string;
  isPublished: boolean;
  approvalStatus: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  createdByAdminId?: number;
  createdByAdminName?: string;
  createdByUserId?: number;
  createdByUserName?: string;
  reviewedByAdminId?: number;
  reviewedByAdminName?: string;
  reviewNotes?: string | null;
  thumbnailUrl?: string;
  version: number;
}

/** List response for fetching all layouts */
export interface LayoutListResponse {
  layouts: HeroLayoutResponse[];
  total: number;
}

export interface ReviewHeroLayoutRequest {
  reviewNotes?: string;
  publishImmediately?: boolean;
}

export interface HeroNotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  targetUrl: string;
  createdAtUtc: string;
}

export interface HeroNotificationListResponse {
  notifications: HeroNotificationItem[];
}

export interface HeroDisplayConfig {
  useDefaultHeroImage: boolean;
  defaultHeroImageUrl: string;
}

// ============================================================================
// Transform Types (for Konva Transformer)
// ============================================================================

/** Transform anchor points */
export type TransformAnchor =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

/** Transform event data */
export interface TransformData {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

// ============================================================================
// Event Handlers
// ============================================================================

/** Callback types for element interactions */
export type OnElementSelect = (elementId: string | null) => void;
export type OnElementUpdate = (elementId: string, updates: Partial<CanvasElement>) => void;
export type OnElementDelete = (elementId: string) => void;
export type OnElementDuplicate = (elementId: string) => void;
export type OnLayerReorder = (elementId: string, direction: 'up' | 'down' | 'top' | 'bottom') => void;

// ============================================================================
// Default Values Factory
// ============================================================================

/** Default canvas dimensions */
export const DEFAULT_CANVAS_DIMENSIONS: CanvasDimensions = {
  desktop: { width: 1200, height: 600 },
  tablet: { width: 768, height: 500 },
  mobile: { width: 375, height: 400 },
};

/** Create default text properties */
export function createDefaultTextProperties(): TextProperties {
  return {
    content: 'Enter text here',
    fontSize: 24,
    fontFamily: 'Arial',
    fontWeight: 'normal',
    color: '#000000',
    align: 'left',
    lineHeight: 1.2,
    letterSpacing: 0,
    shadowColor: '#000000',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
  };
}

/** Create default image properties */
export function createDefaultImageProperties(): ImageProperties {
  return {
    src: '',
    opacity: 1,
    cornerRadius: 0,
    objectFit: 'cover',
  };
}

/** Create default button properties */
export function createDefaultButtonProperties(): ButtonProperties {
  return {
    label: 'Click Me',
    fontSize: 16,
    fontFamily: 'Arial',
    fontWeight: 'bold',
    textColor: '#FFFFFF',
    backgroundColor: '#3B82F6',
    hoverTextColor: '#FFFFFF',
    hoverBackgroundColor: '#1D4ED8',
    borderRadius: 8,
    borderWidth: 0,
    borderColor: '#000000',
    hoverBorderColor: '#1D4ED8',
    paddingX: 24,
    paddingY: 12,
    linkUrl: '/',
    openInNewTab: false,
    icon: 'arrow-right',
    shadowColor: '#1E3A8A',
    shadowBlur: 6,
  };
}

/** Generate unique ID for elements */
export function generateElementId(): string {
  return `element_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/** Create a new canvas element with defaults */
export function createCanvasElement(
  type: ElementType,
  overrides: Partial<CanvasElement> = {}
): CanvasElement {
  const id = generateElementId();
  const baseElement: Omit<CanvasElement, 'properties'> = {
    id,
    type,
    name: `${type.charAt(0).toUpperCase() + type.slice(1)} ${id.slice(-4)}`,
    x: 100,
    y: 100,
    width: type === 'text' ? 200 : type === 'button' ? 120 : 200,
    height: type === 'text' ? 40 : type === 'button' ? 44 : 150,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    visible: true,
    locked: false,
    animation: 'none',
    animationDuration: 500,
    zIndex: Date.now(),
  };

  let properties: ElementProperties;
  switch (type) {
    case 'text':
      properties = createDefaultTextProperties();
      break;
    case 'image':
      properties = createDefaultImageProperties();
      break;
    case 'button':
      properties = createDefaultButtonProperties();
      break;
  }

  return {
    ...baseElement,
    properties,
    ...overrides,
  };
}

/** Create default layout state */
export function createDefaultLayoutState(): HeroLayoutState {
  return {
    name: 'Untitled Layout',
    elements: [],
    canvasWidth: DEFAULT_CANVAS_DIMENSIONS.desktop.width,
    canvasHeight: DEFAULT_CANVAS_DIMENSIONS.desktop.height,
    backgroundColor: '#FFFFFF',
    backgroundImage: undefined,
    gridSize: 10,
  };
}

/** Create default editor state */
export function createDefaultEditorState(): EditorState {
  return {
    layout: createDefaultLayoutState(),
    selectedElementId: null,
    previewMode: 'desktop',
    isPreviewActive: false,
    zoom: 1,
    showGrid: true,
    snapToGrid: true,
  };
}
