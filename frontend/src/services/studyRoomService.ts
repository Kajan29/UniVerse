import api from './api';
import type { FurnitureItem, RoomConfig, RoomShape } from '../components/admin/pages/StudyAreaCreator/types';

const BASE_URL = '/admin/study-rooms';

interface StudyRoomApiModel {
  id: number;
  name: string;
  width: number;
  height: number;
  shape: RoomShape;
  color: string;
  furniture: FurnitureItem[];
  tableCount: number;
  chairCount: number;
  plugTableCount: number;
  createdAt: string;
  updatedAt: string;
}

type SaveRoomPayload = {
  name: string;
  width: number;
  height: number;
  shape: RoomShape;
  color: string;
  furniture: FurnitureItem[];
};

const normalizeRoom = (room: StudyRoomApiModel): RoomConfig => ({
  id: String(room.id),
  name: room.name,
  width: room.width,
  height: room.height,
  shape: room.shape,
  color: room.color,
  furniture: room.furniture ?? [],
  createdAt: room.createdAt,
  updatedAt: room.updatedAt,
});

const buildPayload = (room: SaveRoomPayload) => ({
  name: room.name,
  width: room.width,
  height: room.height,
  shape: room.shape,
  color: room.color,
  furniture: room.furniture,
});

const getRoomNumericId = (roomId: string): number => {
  const parsed = Number(roomId);
  if (!Number.isFinite(parsed)) {
    throw new Error('Invalid room id');
  }

  return parsed;
};

export const studyRoomService = {
  async getRooms(): Promise<RoomConfig[]> {
    const response = await api.get<StudyRoomApiModel[]>(BASE_URL);
    return response.data.map(normalizeRoom);
  },

  async createRoom(room: SaveRoomPayload): Promise<RoomConfig> {
    const response = await api.post<StudyRoomApiModel>(BASE_URL, buildPayload(room));
    return normalizeRoom(response.data);
  },

  async updateRoom(room: RoomConfig): Promise<RoomConfig> {
    const response = await api.put<StudyRoomApiModel>(`${BASE_URL}/${getRoomNumericId(room.id)}`, buildPayload(room));
    return normalizeRoom(response.data);
  },

  async deleteRoom(roomId: string): Promise<void> {
    await api.delete(`${BASE_URL}/${getRoomNumericId(roomId)}`);
  },
};

export default studyRoomService;