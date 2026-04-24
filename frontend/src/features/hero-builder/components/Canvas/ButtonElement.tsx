/**
 * ButtonElement - Konva component for button elements
 *
 * Renders interactive buttons on the canvas with support for:
 * - Background color and border styling
 * - Text label customization
 * - Dragging, resizing, and rotation
 */

import React, { useRef, useEffect, useState } from 'react';
import { Group, Rect, Text, Transformer } from 'react-konva';
import Konva from 'konva';
import { AnimationType, CanvasElement, isButtonProperties, ButtonProperties } from '../../types';

interface ButtonElementProps {
  element: CanvasElement;
  isSelected: boolean;
  isPreview: boolean;
  onSelect: () => void;
  onTransformEnd: (attrs: Partial<CanvasElement>) => void;
  onDragEnd: (attrs: { x: number; y: number }) => void;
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

export const ButtonElement: React.FC<ButtonElementProps> = ({
  element,
  isSelected,
  isPreview,
  onSelect,
  onTransformEnd,
  onDragEnd,
}) => {
  const groupRef = useRef<Konva.Group>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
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

  // Ensure properties is button type
  if (!isButtonProperties(element.properties)) {
    console.error('ButtonElement received non-button properties');
    return null;
  }

  const props = element.properties as ButtonProperties;
  const iconPrefix = props.icon === 'arrow-right'
    ? '→ '
    : props.icon === 'play'
      ? '▶ '
      : props.icon === 'calendar'
        ? '◴ '
        : props.icon === 'image'
          ? '▣ '
          : props.icon === 'sparkles'
            ? '✦ '
            : '';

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
      width: Math.max(40, node.width() * scaleX),
      height: Math.max(30, node.height() * scaleY),
      rotation: node.rotation(),
    });
  };

  // Calculate text position for centering
  const textWidth = element.width - props.paddingX * 2;
  const textHeight = element.height - props.paddingY * 2;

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
        opacity={element.opacity * previewMotion.opacity}
        visible={element.visible}
      >
        {/* Button background */}
        <Rect
          width={element.width}
          height={element.height}
          fill={props.backgroundColor}
          cornerRadius={props.borderRadius}
          stroke={props.borderWidth > 0 ? props.borderColor : undefined}
          strokeWidth={props.borderWidth}
          shadowColor={props.shadowBlur > 0 ? props.shadowColor : undefined}
          shadowBlur={props.shadowBlur}
          shadowOffsetY={2}
        />

        {/* Button label */}
        <Text
          text={`${iconPrefix}${props.label}`}
          fontSize={props.fontSize}
          fontStyle={props.fontWeight === 'bold' ? 'bold' : 'normal'}
          fontFamily={props.fontFamily}
          fill={props.textColor}
          width={element.width}
          height={element.height}
          align="center"
          verticalAlign="middle"
          wrap="none"
          ellipsis={true}
        />

        {/* Selection indicator */}
        {isSelected && !isPreview && (
          <Rect
            width={element.width}
            height={element.height}
            stroke="#3B82F6"
            strokeWidth={2}
            cornerRadius={props.borderRadius}
            fill="transparent"
          />
        )}
      </Group>

      {/* Transformer for resizing/rotating */}
      {isSelected && !isPreview && (
        <Transformer
          ref={transformerRef}
          boundBoxFunc={(oldBox, newBox) => {
            // Limit minimum size
            if (newBox.width < 40 || newBox.height < 30) {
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
