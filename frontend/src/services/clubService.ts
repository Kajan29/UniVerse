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

  assignMember: async (studentId: number, clubId: number, position = 'member') => {
    const response = await api.post('/club/members', { studentId, clubId, position });
    return response.data;
  },

  removeMember: async (studentId: number, clubId: number) => {
    const response = await api.delete(`/club/members/${studentId}/${clubId}`);
    return response.data;
  },

  updatePosition: async (studentId: number, clubId: number, position: string) => {
    const response = await api.put('/club/members/position', { studentId, clubId, position });
    return response.data;
  },
};
