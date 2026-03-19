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
