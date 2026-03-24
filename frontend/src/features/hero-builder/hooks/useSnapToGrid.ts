/**
 * useSnapToGrid - Snap-to-grid alignment utility hook
 *
 * Provides functions to snap element positions and dimensions to a grid,
 * making it easier for users to align elements precisely.
 */

import { useCallback, useMemo } from 'react';

interface SnapConfig {
  gridSize: number;
  enabled: boolean;
}

interface SnapResult {
  x: number;
  y: number;
}

interface SnapDimensionResult {
  width: number;
  height: number;
}

interface UseSnapToGridReturn {
  /** Snap a position to the grid */
  snapPosition: (x: number, y: number) => SnapResult;
  /** Snap dimensions to the grid */
  snapDimensions: (width: number, height: number) => SnapDimensionResult;
  /** Snap both position and dimensions */
  snapAll: (x: number, y: number, width: number, height: number) => SnapResult & SnapDimensionResult;
  /** Get the nearest grid line */
  nearestGridLine: (value: number) => number;
  /** Check if a value is on the grid */
  isOnGrid: (value: number) => boolean;
  /** Current grid size */
  gridSize: number;
  /** Whether snapping is enabled */
  enabled: boolean;
}

export function useSnapToGrid(config: SnapConfig): UseSnapToGridReturn {
  const { gridSize, enabled } = config;

  // Memoize the snap function
  const snap = useCallback(
    (value: number): number => {
      if (!enabled || gridSize <= 0) return value;
      return Math.round(value / gridSize) * gridSize;
    },
    [gridSize, enabled]
  );

  const snapPosition = useCallback(
    (x: number, y: number): SnapResult => ({
      x: snap(x),
      y: snap(y),
    }),
    [snap]
  );

  const snapDimensions = useCallback(
    (width: number, height: number): SnapDimensionResult => ({
      width: Math.max(gridSize, snap(width)),
      height: Math.max(gridSize, snap(height)),
    }),
    [snap, gridSize]
  );

  const snapAll = useCallback(
    (x: number, y: number, width: number, height: number) => ({
      ...snapPosition(x, y),
      ...snapDimensions(width, height),
    }),
    [snapPosition, snapDimensions]
  );

  const nearestGridLine = useCallback(
    (value: number): number => {
      if (gridSize <= 0) return value;
      return Math.round(value / gridSize) * gridSize;
    },
    [gridSize]
  );

  const isOnGrid = useCallback(
    (value: number): boolean => {
      if (gridSize <= 0) return true;
      return value % gridSize === 0;
    },
    [gridSize]
  );

  return {
    snapPosition,
    snapDimensions,
    snapAll,
    nearestGridLine,
    isOnGrid,
    gridSize,
    enabled,
  };
}

/**
 * Smart alignment hook - detects element edges and centers for smart guides
 */
interface AlignmentGuide {
  position: number;
  orientation: 'horizontal' | 'vertical';
  type: 'edge' | 'center';
  sourceElementId: string;
}

interface BoundingBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface UseSmartAlignReturn {
  /** Get snap guides for a moving element */
  getSnapGuides: (
    movingBox: BoundingBox,
    allBoxes: BoundingBox[],
    threshold?: number
  ) => {
    guides: AlignmentGuide[];
    snappedPosition: { x: number; y: number };
  };
}

export function useSmartAlign(): UseSmartAlignReturn {
  const getSnapGuides = useCallback(
    (
      movingBox: BoundingBox,
      allBoxes: BoundingBox[],
      threshold = 5
    ): { guides: AlignmentGuide[]; snappedPosition: { x: number; y: number } } => {
      const guides: AlignmentGuide[] = [];
      let snappedX = movingBox.x;
      let snappedY = movingBox.y;

      // Calculate edges and center of moving element
      const movingEdges = {
        left: movingBox.x,
        right: movingBox.x + movingBox.width,
        top: movingBox.y,
        bottom: movingBox.y + movingBox.height,
        centerX: movingBox.x + movingBox.width / 2,
        centerY: movingBox.y + movingBox.height / 2,
      };

      // Check against all other elements
      for (const box of allBoxes) {
        if (box.id === movingBox.id) continue;

        const targetEdges = {
          left: box.x,
          right: box.x + box.width,
          top: box.y,
          bottom: box.y + box.height,
          centerX: box.x + box.width / 2,
          centerY: box.y + box.height / 2,
        };

        // Check vertical alignments (left edge, right edge, center)
        const verticalChecks = [
          { moving: movingEdges.left, target: targetEdges.left, type: 'edge' as const, offsetX: 0 },
          { moving: movingEdges.left, target: targetEdges.right, type: 'edge' as const, offsetX: 0 },
          { moving: movingEdges.right, target: targetEdges.left, type: 'edge' as const, offsetX: movingBox.width },
          { moving: movingEdges.right, target: targetEdges.right, type: 'edge' as const, offsetX: movingBox.width },
          { moving: movingEdges.centerX, target: targetEdges.centerX, type: 'center' as const, offsetX: movingBox.width / 2 },
        ];

        for (const check of verticalChecks) {
          const diff = Math.abs(check.moving - check.target);
          if (diff <= threshold) {
            guides.push({
              position: check.target,
              orientation: 'vertical',
              type: check.type,
              sourceElementId: box.id,
            });
            snappedX = check.target - check.offsetX;
          }
        }

        // Check horizontal alignments (top edge, bottom edge, center)
        const horizontalChecks = [
          { moving: movingEdges.top, target: targetEdges.top, type: 'edge' as const, offsetY: 0 },
          { moving: movingEdges.top, target: targetEdges.bottom, type: 'edge' as const, offsetY: 0 },
          { moving: movingEdges.bottom, target: targetEdges.top, type: 'edge' as const, offsetY: movingBox.height },
          { moving: movingEdges.bottom, target: targetEdges.bottom, type: 'edge' as const, offsetY: movingBox.height },
          { moving: movingEdges.centerY, target: targetEdges.centerY, type: 'center' as const, offsetY: movingBox.height / 2 },
        ];

        for (const check of horizontalChecks) {
          const diff = Math.abs(check.moving - check.target);
          if (diff <= threshold) {
            guides.push({
              position: check.target,
              orientation: 'horizontal',
              type: check.type,
              sourceElementId: box.id,
            });
            snappedY = check.target - check.offsetY;
          }
        }
      }

      return {
        guides,
        snappedPosition: { x: snappedX, y: snappedY },
      };
    },
    []
  );

  return { getSnapGuides };
}
