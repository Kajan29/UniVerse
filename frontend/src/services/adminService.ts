import api from './api';
import type { UserListItem, DashboardStats, ActivityLog } from '../types/user';

export const adminService = {
  getDashboard: async (): Promise<DashboardStats> => {
    const response = await api.get('/admin/dashboard');
    return response.data;
  },

  getAllUsers: async (role?: string, isActive?: boolean): Promise<UserListItem[]> => {
    const params = new URLSearchParams();
    if (role) params.append('role', role);
    if (isActive !== undefined) params.append('isActive', String(isActive));
    const response = await api.get(`/admin/users?${params.toString()}`);
    return response.data;
  },

  getUser: async (id: number) => {
    const response = await api.get(`/admin/users/${id}`);
    return response.data;
  },

  createUser: async (data: {
    email: string;
    username: string;
    firstName: string;
    lastName: string;
    role: string;
    department?: string;
    phoneNumber?: string;
    address?: string;
  }): Promise<UserListItem> => {
    const response = await api.post('/admin/users', data);
    return response.data;
  },

  updateUserStatus: async (id: number, isActive: boolean) => {
    const response = await api.put(`/admin/users/${id}/status`, { isActive });
    return response.data;
  },

  updateUserRole: async (id: number, role: string) => {
    const response = await api.put(`/admin/users/${id}/role`, { role });
    return response.data;
  },

  deleteUser: async (id: number) => {
    const response = await api.delete(`/admin/users/${id}`);
    return response.data;
  },

  getActivityLogs: async (count = 50): Promise<ActivityLog[]> => {
    const response = await api.get(`/admin/activity-logs?count=${count}`);
    return response.data;
  },
};
