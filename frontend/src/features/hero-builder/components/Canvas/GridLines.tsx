/**
 * GridLines - Draws snap-to-grid lines on canvas
 *
 * Renders a subtle grid pattern to help users align elements.
 * The grid respects the current grid size setting.
 */

import React, { useMemo } from 'react';
import { Line, Group } from 'react-konva';

interface GridLinesProps {
  width: number;
  height: number;
  gridSize: number;
  visible: boolean;
}

export const GridLines: React.FC<GridLinesProps> = ({
  width,
  height,
  gridSize,
  visible,
}) => {
  // Generate grid lines
  const lines = useMemo(() => {
    if (!visible || gridSize <= 0) return { vertical: [], horizontal: [] };

    const vertical: number[] = [];
    const horizontal: number[] = [];

    // Vertical lines
    for (let x = 0; x <= width; x += gridSize) {
      vertical.push(x);
    }

    // Horizontal lines
    for (let y = 0; y <= height; y += gridSize) {
      horizontal.push(y);
    }

    return { vertical, horizontal };
  }, [width, height, gridSize, visible]);

  if (!visible || gridSize <= 0) return null;

  return (
    <Group listening={false}>
      {/* Vertical lines */}
      {lines.vertical.map((x, i) => (
        <Line
          key={`v-${i}`}
          points={[x, 0, x, height]}
          stroke="#E5E7EB"
          strokeWidth={x % (gridSize * 5) === 0 ? 1 : 0.5}
          opacity={x % (gridSize * 5) === 0 ? 0.6 : 0.3}
        />
      ))}

      {/* Horizontal lines */}
      {lines.horizontal.map((y, i) => (
        <Line
          key={`h-${i}`}
          points={[0, y, width, y]}
          stroke="#E5E7EB"
          strokeWidth={y % (gridSize * 5) === 0 ? 1 : 0.5}
          opacity={y % (gridSize * 5) === 0 ? 0.6 : 0.3}
        />
      ))}
    </Group>
  );
};
