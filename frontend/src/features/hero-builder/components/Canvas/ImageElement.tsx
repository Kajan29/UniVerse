/**
 * ImageElement - Konva component for image elements
 *
 * Renders images on the canvas with support for:
 * - Image loading from URL
 * - Opacity and corner radius
 * - Dragging, resizing, and rotation
 */

import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Image as KonvaImage, Group, Rect, Transformer } from 'react-konva';
import Konva from 'konva';
import useImage from 'use-image';
import { CanvasElement, isImageProperties, ImageProperties } from '../../types';

interface ImageElementProps {
  element: CanvasElement;
  isSelected: boolean;
  isPreview: boolean;
  onSelect: () => void;
  onTransformEnd: (attrs: Partial<CanvasElement>) => void;
  onDragEnd: (attrs: { x: number; y: number }) => void;
}

// Placeholder SVG for empty/loading images
const PLACEHOLDER_SVG = `data:image/svg+xml,${encodeURIComponent(`
<svg width="200" height="150" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="#E5E7EB"/>
  <text x="50%" y="50%" font-family="Arial" font-size="14" fill="#9CA3AF" text-anchor="middle" dy="0.3em">
    Click to add image
  </text>
</svg>
`)}`;

export const ImageElement: React.FC<ImageElementProps> = ({
  element,
  isSelected,
  isPreview,
  onSelect,
  onTransformEnd,
  onDragEnd,
}) => {
  const groupRef = useRef<Konva.Group>(null);
  const transformerRef = useRef<Konva.Transformer>(null);

  // Ensure properties is image type
  if (!isImageProperties(element.properties)) {
    console.error('ImageElement received non-image properties');
    return null;
  }

  const props = element.properties as ImageProperties;

  // Load image with use-image hook
  const imageSrc = props.src || PLACEHOLDER_SVG;
  const [image, status] = useImage(imageSrc, 'anonymous');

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

  // Calculate image scaling based on objectFit
  const imageProps = useMemo(() => {
    if (!image) return { x: 0, y: 0, width: element.width, height: element.height };

    const imgRatio = image.width / image.height;
    const boxRatio = element.width / element.height;

    let width = element.width;
    let height = element.height;
    let x = 0;
    let y = 0;

    switch (props.objectFit) {
      case 'contain':
        if (imgRatio > boxRatio) {
          width = element.width;
          height = width / imgRatio;
          y = (element.height - height) / 2;
        } else {
          height = element.height;
          width = height * imgRatio;
          x = (element.width - width) / 2;
        }
        break;
      case 'cover':
        if (imgRatio > boxRatio) {
          height = element.height;
          width = height * imgRatio;
          x = (element.width - width) / 2;
        } else {
          width = element.width;
          height = width / imgRatio;
          y = (element.height - height) / 2;
        }
        break;
      case 'fill':
      default:
        // Use full box dimensions
        break;
    }

    return { x, y, width, height };
  }, [image, element.width, element.height, props.objectFit]);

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
        opacity={element.opacity * props.opacity}
        visible={element.visible}
        clipFunc={
          props.cornerRadius > 0
            ? (ctx) => {
                ctx.beginPath();
                ctx.roundRect(0, 0, element.width, element.height, props.cornerRadius);
                ctx.clip();
              }
            : undefined
        }
      >
        {/* Background for clip area */}
        <Rect
          width={element.width}
          height={element.height}
          fill="transparent"
        />

        {/* The actual image */}
        {status === 'loaded' && image && (
          <KonvaImage
            image={image}
            x={imageProps.x}
            y={imageProps.y}
            width={imageProps.width}
            height={imageProps.height}
          />
        )}

        {/* Loading indicator */}
        {status === 'loading' && (
          <Rect
            width={element.width}
            height={element.height}
            fill="#E5E7EB"
          />
        )}

        {/* Error state */}
        {status === 'failed' && (
          <Rect
            width={element.width}
            height={element.height}
            fill="#FEE2E2"
            stroke="#EF4444"
            strokeWidth={1}
          />
        )}

        {/* Selection border */}
        {isSelected && !isPreview && (
          <Rect
            width={element.width}
            height={element.height}
            stroke="#3B82F6"
            strokeWidth={2}
            dash={[4, 4]}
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
            'top-center',
            'middle-left',
            'middle-right',
            'bottom-center',
          ]}
          rotateEnabled={true}
          borderStroke="#3B82F6"
          borderStrokeWidth={2}
          anchorStroke="#3B82F6"
          anchorFill="#FFFFFF"
          anchorSize={10}
          anchorCornerRadius={2}
          keepRatio={false}
        />
      )}
    </>
  );
};
