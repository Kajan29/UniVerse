/**
 * TextElement - Konva component for text elements
 *
 * Renders editable text on the canvas with support for:
 * - Font customization (size, family, weight)
 * - Text color and alignment
 * - Dragging, resizing, and rotation
 */

import React, { useRef, useEffect, useState } from 'react';
import { Text, Group, Rect, Transformer } from 'react-konva';
import Konva from 'konva';
import { AnimationType, CanvasElement, isTextProperties, TextProperties } from '../../types';

interface TextElementProps {
  element: CanvasElement;
  isSelected: boolean;
  isPreview: boolean;
  onSelect: () => void;
  onTransformEnd: (attrs: Partial<CanvasElement>) => void;
  onDragEnd: (attrs: { x: number; y: number }) => void;
  onDoubleClick?: () => void;
}

const getPreviewMotion = (animation: AnimationType, progress: number) => {
  const easedProgress = Math.max(0, Math.min(progress, 1));

  switch (animation) {
    case 'fade':
      return { xOffset: 0, yOffset: 0, scale: 1, opacity: easedProgress };
    case 'slide-left':
      return { xOffset: -24 * (1 - easedProgress), yOffset: 0, scale: 1, opacity: easedProgress };
    case 'slide-right':
      return { xOffset: 24 * (1 - easedProgress), yOffset: 0, scale: 1, opacity: easedProgress };
    case 'slide-up':
      return { xOffset: 0, yOffset: 24 * (1 - easedProgress), scale: 1, opacity: easedProgress };
    case 'slide-down':
      return { xOffset: 0, yOffset: -24 * (1 - easedProgress), scale: 1, opacity: easedProgress };
    case 'scale':
      return { xOffset: 0, yOffset: 0, scale: 0.92 + easedProgress * 0.08, opacity: easedProgress };
    default:
      return { xOffset: 0, yOffset: 0, scale: 1, opacity: 1 };
  }
};

const VALID_ANIMATIONS = new Set<AnimationType>(['none', 'fade', 'slide-left', 'slide-right', 'slide-up', 'slide-down', 'scale']);

const normalizeAnimation = (value: unknown): AnimationType =>
  typeof value === 'string' && VALID_ANIMATIONS.has(value as AnimationType)
    ? (value as AnimationType)
    : 'none';

const normalizeAnimationDurationMs = (value: unknown): number => {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? Math.max(parsed, 300) : 500;
};

export const TextElement: React.FC<TextElementProps> = ({
  element,
  isSelected,
  isPreview,
  onSelect,
  onTransformEnd,
  onDragEnd,
  onDoubleClick,
}) => {
  const textRef = useRef<Konva.Text>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const groupRef = useRef<Konva.Group>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [previewProgress, setPreviewProgress] = useState(1);
  const normalizedAnimation = normalizeAnimation(element.animation);
  const normalizedDurationMs = normalizeAnimationDurationMs(element.animationDuration);

  useEffect(() => {
    if (!isPreview || normalizedAnimation === 'none') {
      setPreviewProgress(1);
      return;
    }

    setPreviewProgress(0);
    const startedAt = performance.now();

    const animate = (now: number) => {
      const nextProgress = Math.min((now - startedAt) / normalizedDurationMs, 1);
      setPreviewProgress(nextProgress);
      if (nextProgress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      animationFrameRef.current = null;
    };
  }, [element.id, isPreview, normalizedAnimation, normalizedDurationMs]);

  const previewMotion = getPreviewMotion(normalizedAnimation, previewProgress);

  // Ensure properties is text type
  if (!isTextProperties(element.properties)) {
    console.error('TextElement received non-text properties');
    return null;
  }

  const props = element.properties as TextProperties;

  // Attach transformer when selected
  useEffect(() => {
    if (isSelected && transformerRef.current && groupRef.current && !isPreview) {
      transformerRef.current.nodes([groupRef.current]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected, isPreview]);

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    onDragEnd({
      x: e.target.x(),
      y: e.target.y(),
    });
  };

  const handleTransformEnd = () => {
    const node = groupRef.current;
    if (!node) return;

    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    // Reset scale and apply to width/height
    node.scaleX(1);
    node.scaleY(1);

    onTransformEnd({
      x: node.x(),
      y: node.y(),
      width: Math.max(20, node.width() * scaleX),
      height: Math.max(20, node.height() * scaleY),
      rotation: node.rotation(),
    });
  };

  return (
    <>
      <Group
        ref={groupRef}
        x={element.x + previewMotion.xOffset}
        y={element.y + previewMotion.yOffset}
        width={element.width}
        height={element.height}
        rotation={element.rotation}
        scaleX={previewMotion.scale}
        scaleY={previewMotion.scale}
        draggable={!element.locked && !isPreview}
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={handleDragEnd}
        onTransformEnd={handleTransformEnd}
        onDblClick={onDoubleClick}
        onDblTap={onDoubleClick}
        opacity={element.opacity * previewMotion.opacity}
        visible={element.visible}
      >
        {/* Selection background when selected */}
        {isSelected && !isPreview && (
          <Rect
            width={element.width}
            height={element.height}
            fill="rgba(59, 130, 246, 0.1)"
            stroke="rgba(59, 130, 246, 0.5)"
            strokeWidth={1}
            dash={[4, 4]}
          />
        )}

        <Text
          ref={textRef}
          text={props.content}
          fontSize={props.fontSize}
          fontFamily={props.fontFamily}
          fontStyle={props.fontWeight === 'bold' ? 'bold' : 'normal'}
          fill={props.color}
          align={props.align}
          width={element.width}
          height={element.height}
          lineHeight={props.lineHeight}
          letterSpacing={props.letterSpacing}
          shadowColor={props.shadowBlur > 0 ? props.shadowColor : undefined}
          shadowBlur={props.shadowBlur}
          shadowOffsetX={props.shadowOffsetX}
          shadowOffsetY={props.shadowOffsetY}
          wrap="word"
          ellipsis={true}
        />
      </Group>

      {/* Transformer for resizing/rotating */}
      {isSelected && !isPreview && (
        <Transformer
          ref={transformerRef}
          boundBoxFunc={(oldBox, newBox) => {
            // Limit minimum size
            if (newBox.width < 20 || newBox.height < 20) {
              return oldBox;
            }
            return newBox;
          }}
          enabledAnchors={[
            'top-left',
            'top-right',
            'bottom-left',
            'bottom-right',
            'middle-left',
            'middle-right',
          ]}
          rotateEnabled={true}
          borderStroke="#3B82F6"
          borderStrokeWidth={2}
          anchorStroke="#3B82F6"
          anchorFill="#FFFFFF"
          anchorSize={10}
          anchorCornerRadius={2}
        />
      )}
    </>
  );
};
