export type RoomShape = 'rectangle' | 'l-shape' | 'u-shape' | 'circle';
export type EntranceSide = 'top' | 'right' | 'bottom' | 'left';

export interface RoomConfig {
  id: string;
  name: string;
  width: number;
  height: number;
  shape: RoomShape;
  color: string;
  entranceSide: EntranceSide;
  availableFromMinutes: number;
  availableToMinutes: number;
  furniture: FurnitureItem[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TableType = 
  | 'one-side-2chair'    // Table with 2 chairs on one side
  | 'double-side-2chair' // Table with 2 chairs on both sides (4 total)
  | 'double-side-3chair'; // Table with 3 chairs on both sides (6 total)

export interface FurnitureItem {
  id: string;
  type: TableType;
  length: number;
  width: number;
  x: number;
  y: number;
  rotation: number;
  tableNumber: number;
  hasPlug: boolean;
  label: string;
}

export interface DragItem {
  type: TableType;
  hasPlug: boolean;
  length: number;
  width: number;
}

export interface RoomMetrics {
  tables: number;
  chairs: number;
  plugTables: number;
}

export interface RoomDesignTemplate {
  templateId: string;
  name: string;
  description: string;
  spaceUsageRatio: number;
  furniture: FurnitureItem[];
}

export interface RoomMetrics {
  tables: number;
  chairs: number;
  plugTables: number;
}

export const TABLE_LABELS: Record<TableType, string> = {
  'one-side-2chair': '1-Side (2 Chairs)',
  'double-side-2chair': '2-Side (4 Chairs)',
  'double-side-3chair': '2-Side (6 Chairs)',
};

export const FURNITURE_SIZE_LIMITS = {
  minLength: 60,
  maxLength: 220,
  minWidth: 50,
  maxWidth: 160,
};

export const FURNITURE_DEFAULT_SIZE: Record<TableType, { length: number; width: number }> = {
  'one-side-2chair': { length: 90, width: 60 },
  'double-side-2chair': { length: 90, width: 80 },
  'double-side-3chair': { length: 120, width: 80 },
};

export const ROOM_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e',
  '#f97316', '#eab308', '#22c55e', '#06b6d4',
];

export const ROOM_PRESETS: { label: string; width: number; height: number }[] = [
  { label: 'Small (4m × 3m)', width: 400, height: 300 },
  { label: 'Medium (6m × 4m)', width: 600, height: 400 },
  { label: 'Large (8m × 6m)', width: 800, height: 600 },
  { label: 'Extra Large (10m × 8m)', width: 1000, height: 800 },
];

export const getChairCountForType = (type: TableType): number => {
  switch (type) {
    case 'one-side-2chair':
      return 2;
    case 'double-side-2chair':
      return 4;
    case 'double-side-3chair':
      return 6;
  }
};

export const getRoomMetrics = (furniture: FurnitureItem[]): RoomMetrics => ({
  tables: furniture.length,
  chairs: furniture.reduce((total, item) => total + getChairCountForType(item.type), 0),
  plugTables: furniture.filter((item) => item.hasPlug).length,
});

// ─── Furniture capacity helpers ──────────────────────────────────────────────
export const MIN_AREA_PER_FURNITURE = 4000; // cm² per furniture item
export const MAX_FURNITURE_AREA_RATIO = 0.50; // max 50% of room area

export const getMaxFurnitureCount = (roomWidth: number, roomHeight: number): number => {
  const roomArea = roomWidth * roomHeight;
  return roomArea > 0 ? Math.max(1, Math.floor(roomArea / MIN_AREA_PER_FURNITURE)) : 0;
};

export const getTotalFurnitureArea = (furniture: FurnitureItem[]): number =>
  furniture.reduce((sum, item) => sum + item.length * item.width, 0);

export const getFurnitureAreaRatio = (furniture: FurnitureItem[], roomWidth: number, roomHeight: number): number => {
  const roomArea = roomWidth * roomHeight;
  return roomArea > 0 ? getTotalFurnitureArea(furniture) / roomArea : 0;
};

export interface FurnitureCapacityCheck {
  allowed: boolean;
  reason: string | null;
  currentCount: number;
  maxCount: number;
  areaRatio: number;
  maxAreaRatio: number;
}

export const checkFurnitureCapacity = (
  furniture: FurnitureItem[],
  roomWidth: number,
  roomHeight: number,
  newItemLength?: number,
  newItemWidth?: number,
): FurnitureCapacityCheck => {
  const maxCount = getMaxFurnitureCount(roomWidth, roomHeight);
  const roomArea = roomWidth * roomHeight;
  const currentArea = getTotalFurnitureArea(furniture);
  const newArea = newItemLength && newItemWidth ? newItemLength * newItemWidth : 0;
  const totalArea = currentArea + newArea;
  const totalCount = furniture.length + (newArea > 0 ? 1 : 0);
  const areaRatio = roomArea > 0 ? totalArea / roomArea : 0;

  if (totalCount > maxCount) {
    return {
      allowed: false,
      reason: `Room is full. Maximum ${maxCount} furniture items for this room size (${roomWidth / 100}m × ${roomHeight / 100}m).`,
      currentCount: furniture.length,
      maxCount,
      areaRatio,
      maxAreaRatio: MAX_FURNITURE_AREA_RATIO,
    };
  }

  if (areaRatio > MAX_FURNITURE_AREA_RATIO) {
    const usedPercent = Math.round(areaRatio * 1000) / 10;
    return {
      allowed: false,
      reason: `Furniture would use ${usedPercent}% of room area. Maximum allowed is ${MAX_FURNITURE_AREA_RATIO * 100}%.`,
      currentCount: furniture.length,
      maxCount,
      areaRatio,
      maxAreaRatio: MAX_FURNITURE_AREA_RATIO,
    };
  }

  return {
    allowed: true,
    reason: null,
    currentCount: furniture.length,
    maxCount,
    areaRatio,
    maxAreaRatio: MAX_FURNITURE_AREA_RATIO,
  };
};

// ─── Overlap detection helpers ───────────────────────────────────────────────
const MIN_CLEARANCE = 5; // px minimum gap for manual drop blocking
const SAVE_CLEARANCE = 0; // px clearance for save validation (matches backend)

/** Get the visual bounding box of a furniture item accounting for rotation */
export const getVisualBounds = (item: FurnitureItem): { vx: number; vy: number; vw: number; vh: number } => {
  const rot = ((item.rotation % 360) + 360) % 360;
  if (rot === 90 || rot === 270) {
    const cx = item.x + item.length / 2;
    const cy = item.y + item.width / 2;
    return { vx: cx - item.width / 2, vy: cy - item.length / 2, vw: item.width, vh: item.length };
  }
  return { vx: item.x, vy: item.y, vw: item.length, vh: item.width };
};

/** Check if two rectangles overlap (with clearance) */
const rectsOverlap = (
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number,
  clearance: number,
): boolean => {
  return ax < bx + bw + clearance
    && ax + aw + clearance > bx
    && ay < by + bh + clearance
    && ay + ah + clearance > by;
};

/** Check if a new item at (x, y) would overlap any existing furniture */
export const wouldOverlapExisting = (
  x: number, y: number, length: number, width: number, rotation: number,
  existingFurniture: FurnitureItem[],
  excludeId?: string,
): FurnitureItem | null => {
  const tempItem: FurnitureItem = { id: '__check__', type: 'one-side-2chair', x, y, length, width, rotation, tableNumber: 0, hasPlug: false, label: '' };
  const newBounds = getVisualBounds(tempItem);

  for (const existing of existingFurniture) {
    if (excludeId && existing.id === excludeId) continue;
    const eBounds = getVisualBounds(existing);
    if (rectsOverlap(
      newBounds.vx, newBounds.vy, newBounds.vw, newBounds.vh,
      eBounds.vx, eBounds.vy, eBounds.vw, eBounds.vh,
      MIN_CLEARANCE,
    )) {
      return existing;
    }
  }
  return null;
};

/** Count how many pairs of furniture items overlap in a layout */
export const countOverlaps = (furniture: FurnitureItem[]): number => {
  let count = 0;
  for (let i = 0; i < furniture.length; i++) {
    const a = getVisualBounds(furniture[i]);
    for (let j = i + 1; j < furniture.length; j++) {
      const b = getVisualBounds(furniture[j]);
      if (rectsOverlap(a.vx, a.vy, a.vw, a.vh, b.vx, b.vy, b.vw, b.vh, SAVE_CLEARANCE)) {
        count++;
      }
    }
  }
  return count;
};
