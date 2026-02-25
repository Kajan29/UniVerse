import api from './api';
import type { UserListItem, DashboardStats, BulkImportResult, BulkImportPreview, ActivityLog } from '../types/user';

export const adminService = {
  getDashboard: async (): Promise<DashboardStats> => {
    const response = await api.get('/admin/dashboard');
    return response.data;
  },

  getAllUsers: async (): Promise<UserListItem[]> => {
    const response = await api.get('/admin/users');
    return response.data;
  },

  getUser: async (userType: string, id: number) => {
    const response = await api.get(`/admin/users/${userType}/${id}`);
    return response.data;
  },

  createStudent: async (data: {
    email: string;
    firstName: string;
    lastName: string;
    departmentId: number;
    phoneNumber?: string;
    address?: string;
    dateOfBirth?: string;
    gender?: string;
  }): Promise<UserListItem> => {
    const response = await api.post('/admin/students', data);
    return response.data;
  },

  previewBulkImport: async (file: File): Promise<BulkImportPreview> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/admin/students/bulk-import/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  bulkImportStudents: async (file: File): Promise<BulkImportResult> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/admin/students/bulk-import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  deactivateUser: async (userType: string, id: number) => {
    const response = await api.post(`/admin/users/${userType}/${id}/deactivate`);
    return response.data;
  },

  activateUser: async (userType: string, id: number) => {
    const response = await api.post(`/admin/users/${userType}/${id}/activate`);
    return response.data;
  },

  deleteUser: async (userType: string, id: number) => {
    const response = await api.delete(`/admin/users/${userType}/${id}`);
    return response.data;
  },

  getActivityLogs: async (count = 50): Promise<ActivityLog[]> => {
    const response = await api.get(`/admin/activity-logs?count=${count}`);
    return response.data;
  },
};
