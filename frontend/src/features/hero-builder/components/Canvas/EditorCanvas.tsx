/**
 * EditorCanvas - Main canvas component for the Hero Builder
 *
 * This is the primary editing surface where users can:
 * - Add and manipulate elements (text, images, buttons)
 * - Drag and drop elements
 * - Resize and rotate elements
 * - Select and deselect elements
 */

import React, { useRef, useCallback, useMemo } from 'react';
import { Stage, Layer, Rect, Image as KonvaImage } from 'react-konva';
import Konva from 'konva';
import useImage from 'use-image';
import { CanvasElement, PreviewMode, DEFAULT_CANVAS_DIMENSIONS } from '../../types';
import { useSnapToGrid, useSmartAlign } from '../../hooks';
import { TextElement } from './TextElement';
import { ImageElement } from './ImageElement';
import { ButtonElement } from './ButtonElement';
import { GridLines } from './GridLines';

interface EditorCanvasProps {
  width: number;
  height: number;
  backgroundColor: string;
  backgroundImage?: string;
  elements: CanvasElement[];
  selectedElementId: string | null;
  previewMode: PreviewMode;
  isPreviewActive: boolean;
  zoom: number;
  showGrid: boolean;
  snapToGrid: boolean;
  gridSize: number;
  onSelectElement: (id: string | null) => void;
  onUpdateElement: (id: string, attrs: Partial<CanvasElement>) => void;
  onDoubleClickText?: (id: string) => void;
}

export const EditorCanvas: React.FC<EditorCanvasProps> = ({
  width,
  height,
  backgroundColor,
  backgroundImage,
  elements,
  selectedElementId,
  previewMode,
  isPreviewActive,
  zoom,
  showGrid,
  snapToGrid: snapEnabled,
  gridSize,
  onSelectElement,
  onUpdateElement,
  onDoubleClickText,
}) => {
  const stageRef = useRef<Konva.Stage>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Get current canvas dimensions based on preview mode
  const canvasDimensions = useMemo(() => {
    if (isPreviewActive) {
      return DEFAULT_CANVAS_DIMENSIONS[previewMode];
    }
    return { width, height };
  }, [previewMode, isPreviewActive, width, height]);

  // Load background image
  const [bgImage] = useImage(backgroundImage || '', 'anonymous');

  // Snap to grid hook
  const { snapPosition } = useSnapToGrid({
    gridSize,
    enabled: snapEnabled && !isPreviewActive,
  });

  // Smart alignment for element snapping
  const { getSnapGuides } = useSmartAlign();

  // Handle stage click (deselect when clicking empty space)
  const handleStageClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      // Only deselect if clicking on the stage background
      if (e.target === e.target.getStage() || e.target.name() === 'background') {
        onSelectElement(null);
      }
    },
    [onSelectElement]
  );

  // Handle element drag with snapping
  const handleDragEnd = useCallback(
    (id: string, position: { x: number; y: number }) => {
      const snappedPosition = snapPosition(position.x, position.y);
      onUpdateElement(id, snappedPosition);
    },
    [onUpdateElement, snapPosition]
  );

  // Handle element transform end
  const handleTransformEnd = useCallback(
    (id: string, attrs: Partial<CanvasElement>) => {
      // Snap position if enabled
      if (attrs.x !== undefined && attrs.y !== undefined) {
        const snapped = snapPosition(attrs.x, attrs.y);
        attrs.x = snapped.x;
        attrs.y = snapped.y;
      }
      onUpdateElement(id, attrs);
    },
    [onUpdateElement, snapPosition]
  );

  // Sort elements by z-index for proper layering
  const sortedElements = useMemo(() => {
    return [...elements].sort((a, b) => a.zIndex - b.zIndex);
  }, [elements]);

  // Render element based on type
  const renderElement = useCallback(
    (element: CanvasElement) => {
      const isSelected = element.id === selectedElementId;
      const commonProps = {
        element,
        isSelected,
        isPreview: isPreviewActive,
        onSelect: () => onSelectElement(element.id),
        onDragEnd: (pos: { x: number; y: number }) => handleDragEnd(element.id, pos),
        onTransformEnd: (attrs: Partial<CanvasElement>) =>
          handleTransformEnd(element.id, attrs),
      };

      switch (element.type) {
        case 'text':
          return (
            <TextElement
              key={element.id}
              {...commonProps}
              onDoubleClick={() => onDoubleClickText?.(element.id)}
            />
          );
        case 'image':
          return <ImageElement key={element.id} {...commonProps} />;
        case 'button':
          return <ButtonElement key={element.id} {...commonProps} />;
        default:
          return null;
      }
    },
    [
      selectedElementId,
      isPreviewActive,
      onSelectElement,
      handleDragEnd,
      handleTransformEnd,
      onDoubleClickText,
    ]
  );

  // Calculate scaled dimensions for display
  const displayWidth = canvasDimensions.width * zoom;
  const displayHeight = canvasDimensions.height * zoom;

  return (
    <div
      ref={containerRef}
      className="relative h-full overflow-auto rounded-[2rem] bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.9),_rgba(241,245,249,0.95)_52%,_rgba(226,232,240,1))]"
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.16)]"
        style={{
          width: displayWidth,
          height: displayHeight,
          flexShrink: 0,
        }}
      >
        <Stage
          ref={stageRef}
          width={displayWidth}
          height={displayHeight}
          scaleX={zoom}
          scaleY={zoom}
          onClick={handleStageClick}
          onTap={handleStageClick}
          style={{ cursor: isPreviewActive ? 'default' : 'crosshair' }}
        >
          <Layer>
            {/* Background */}
            <Rect
              name="background"
              x={0}
              y={0}
              width={canvasDimensions.width}
              height={canvasDimensions.height}
              fill={backgroundColor}
            />

            {/* Background Image */}
            {bgImage && (
              <KonvaImage
                image={bgImage}
                x={0}
                y={0}
                width={canvasDimensions.width}
                height={canvasDimensions.height}
                listening={false}
              />
            )}

            {/* Grid Lines */}
            {showGrid && !isPreviewActive && (
              <GridLines
                width={canvasDimensions.width}
                height={canvasDimensions.height}
                gridSize={gridSize}
                visible={showGrid}
              />
            )}
          </Layer>

          {/* Elements Layer */}
          <Layer>
            {sortedElements.map(renderElement)}
          </Layer>
        </Stage>
      </div>

      {/* Preview mode indicator */}
      {isPreviewActive && (
        <div className="absolute left-5 top-5 rounded-full bg-slate-900 px-3 py-1.5 text-sm font-medium text-white shadow-lg">
          Preview Mode: {previewMode.charAt(0).toUpperCase() + previewMode.slice(1)}
        </div>
      )}
    </div>
  );
};

export default EditorCanvas;
