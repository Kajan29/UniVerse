import api from './api';
import type { Club, ClubMember } from '../types/user';

export const clubService = {
  getAll: async (): Promise<Club[]> => {
    const response = await api.get('/club');
    return response.data;
  },

  getById: async (id: number): Promise<Club> => {
    const response = await api.get(`/club/${id}`);
    return response.data;
  },

  getMembers: async (clubId: number): Promise<ClubMember[]> => {
    const response = await api.get(`/club/${clubId}/members`);
    return response.data;
  },

  create: async (data: { name: string; description: string }): Promise<Club> => {
    const response = await api.post('/club', data);
    return response.data;
  },

  update: async (id: number, data: { name?: string; description?: string; isActive?: boolean }): Promise<Club> => {
    const response = await api.put(`/club/${id}`, data);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/club/${id}`);
    return response.data;
  },

  assignMember: async (clubId: number, data: { studentId: number; position: string }) => {
    const response = await api.post('/club/members', { ...data, clubId });
    return response.data;
  },

  removeMember: async (clubId: number, studentId: number) => {
    const response = await api.delete(`/club/members/${studentId}/${clubId}`);
    return response.data;
  },

  updatePosition: async (clubId: number, studentId: number, data: { position: string }) => {
    const response = await api.put('/club/members/position', { studentId, clubId, position: data.position });
    return response.data;
  },
};
