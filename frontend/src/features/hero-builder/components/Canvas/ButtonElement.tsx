/**
 * ButtonElement - Konva component for button elements
 *
 * Renders interactive buttons on the canvas with support for:
 * - Background color and border styling
 * - Text label customization
 * - Dragging, resizing, and rotation
 */

import React, { useRef, useEffect } from 'react';
import { Group, Rect, Text, Transformer } from 'react-konva';
import Konva from 'konva';
import { CanvasElement, isButtonProperties, ButtonProperties } from '../../types';

interface ButtonElementProps {
  element: CanvasElement;
  isSelected: boolean;
  isPreview: boolean;
  onSelect: () => void;
  onTransformEnd: (attrs: Partial<CanvasElement>) => void;
  onDragEnd: (attrs: { x: number; y: number }) => void;
}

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

  // Ensure properties is button type
  if (!isButtonProperties(element.properties)) {
    console.error('ButtonElement received non-button properties');
    return null;
  }

  const props = element.properties as ButtonProperties;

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
        x={element.x}
        y={element.y}
        width={element.width}
        height={element.height}
        rotation={element.rotation}
        draggable={!element.locked && !isPreview}
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={handleDragEnd}
        onTransformEnd={handleTransformEnd}
        opacity={element.opacity}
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
          shadowColor="rgba(0, 0, 0, 0.1)"
          shadowBlur={4}
          shadowOffsetY={2}
        />

        {/* Button label */}
        <Text
          text={props.label}
          fontSize={props.fontSize}
          fontStyle={props.fontWeight === 'bold' ? 'bold' : 'normal'}
          fontFamily="Arial"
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
