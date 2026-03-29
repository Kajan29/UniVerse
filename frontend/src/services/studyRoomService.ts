import api from './api';
import { isAxiosError } from 'axios';
import type { EntranceSide, FurnitureItem, RoomConfig, RoomShape } from '../components/admin/pages/StudyAreaCreator/types';

const BASE_URL = '/admin/study-rooms';

const getDefaultFurnitureSize = (type: string): { length: number; width: number } => {
  switch (type) {
    case 'double-side-2chair':
      return { length: 90, width: 80 };
    case 'double-side-3chair':
      return { length: 120, width: 80 };
    case 'one-side-2chair':
    default:
      return { length: 90, width: 60 };
  }
};

const normalizeFurniture = (items: FurnitureItem[] | undefined): FurnitureItem[] =>
  (items ?? []).map((item) => {
    const defaults = getDefaultFurnitureSize(item.type);
    return {
      ...item,
      length: Number.isFinite(item.length) && item.length > 0 ? item.length : defaults.length,
      width: Number.isFinite(item.width) && item.width > 0 ? item.width : defaults.width,
    };
  });

interface StudyRoomApiModel {
  id: number;
  name: string;
  width: number;
  height: number;
  shape: RoomShape;
  color: string;
  entranceSide: EntranceSide;
  availableFromMinutes: number;
  availableToMinutes: number;
  furniture: FurnitureItem[];
  tableCount: number;
  chairCount: number;
  plugTableCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TemplateApiModel {
  templateId: string;
  name: string;
  description: string;
  spaceUsageRatio: number;
  furniture: FurnitureItem[];
}

interface TemplateResponseApiModel {
  usedAi: boolean;
  message: string;
  templates: TemplateApiModel[];
}

export type GenerateTemplateRequest = {
  templateCount?: number;
  oneSide2ChairCount?: number;
  doubleSide2ChairCount?: number;
  doubleSide3ChairCount?: number;
  useSelectedInventory?: boolean;
};

type SaveRoomPayload = {
  name: string;
  width: number;
  height: number;
  shape: RoomShape;
  color: string;
  entranceSide: EntranceSide;
  availableFromMinutes: number;
  availableToMinutes: number;
  furniture: FurnitureItem[];
};

const normalizeRoom = (room: StudyRoomApiModel): RoomConfig => ({
  id: String(room.id),
  name: room.name,
  width: room.width,
  height: room.height,
  shape: room.shape,
  color: room.color,
  entranceSide: room.entranceSide,
  availableFromMinutes: room.availableFromMinutes,
  availableToMinutes: room.availableToMinutes,
  furniture: normalizeFurniture(room.furniture),
  isActive: room.isActive ?? true,
  createdAt: room.createdAt,
  updatedAt: room.updatedAt,
});

const buildPayload = (room: SaveRoomPayload) => ({
  name: room.name,
  width: room.width,
  height: room.height,
  shape: room.shape,
  color: room.color,
  entranceSide: room.entranceSide,
  availableFromMinutes: room.availableFromMinutes,
  availableToMinutes: room.availableToMinutes,
  furniture: room.furniture,
});

const getRoomNumericId = (roomId: string): number => {
  const parsed = Number(roomId);
  if (!Number.isFinite(parsed)) {
    throw new Error('Invalid room id');
  }

  return parsed;
};

const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};

export const studyRoomService = {
  async getRooms(): Promise<RoomConfig[]> {
    try {
      const response = await api.get<StudyRoomApiModel[]>(BASE_URL);
      return response.data.map(normalizeRoom);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load study rooms.'));
    }
  },

  async createRoom(room: SaveRoomPayload): Promise<RoomConfig> {
    try {
      const response = await api.post<StudyRoomApiModel>(BASE_URL, buildPayload(room));
      return normalizeRoom(response.data);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to create room.'));
    }
  },

  async updateRoom(room: RoomConfig): Promise<RoomConfig> {
    try {
      const response = await api.put<StudyRoomApiModel>(`${BASE_URL}/${getRoomNumericId(room.id)}`, buildPayload(room));
      return normalizeRoom(response.data);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to save room changes.'));
    }
  },

  async deleteRoom(roomId: string): Promise<void> {
    try {
      await api.delete(`${BASE_URL}/${getRoomNumericId(roomId)}`);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to delete room.'));
    }
  },

  async generateTemplates(roomId: string, request: GenerateTemplateRequest = {}): Promise<TemplateResponseApiModel> {
    try {
      const response = await api.post<TemplateResponseApiModel>(
        `${BASE_URL}/${getRoomNumericId(roomId)}/templates/generate`,
        {
          templateCount: request.templateCount ?? 5,
          oneSide2ChairCount: request.oneSide2ChairCount,
          doubleSide2ChairCount: request.doubleSide2ChairCount,
          doubleSide3ChairCount: request.doubleSide3ChairCount,
          useSelectedInventory: request.useSelectedInventory ?? false,
        }
      );

      return {
        ...response.data,
        templates: (response.data.templates ?? []).map((template) => ({
          ...template,
          furniture: normalizeFurniture(template.furniture),
        })),
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to generate design templates.'));
    }
  },

  async toggleActive(roomId: string): Promise<RoomConfig> {
    try {
      const response = await api.patch<StudyRoomApiModel>(`${BASE_URL}/${getRoomNumericId(roomId)}/toggle-active`);
      return normalizeRoom(response.data);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to toggle room status.'));
    }
  },
};

export default studyRoomService;