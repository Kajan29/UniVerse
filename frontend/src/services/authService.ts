import api from './api';
import type { AuthResponse } from '../types/user';

export const authService = {
  login: async (identifier: string, password: string, userType: string): Promise<AuthResponse> => {
    // Map frontend userType to backend expected values
    const backendUserType = userType === 'Admin' ? 'Admin' : 'User';
    const response = await api.post('/auth/login', { identifier, password, userType: backendUserType });
    return response.data;
  },

  register: async (data: { email: string; username: string; password: string; firstName: string; lastName: string; role?: string; department?: string }) => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  logout: async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    try {
      await api.post('/auth/logout', { refreshToken });
    } catch { /* ignore */ }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  },

  refreshToken: async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    const response = await api.post('/auth/refresh-token', { refreshToken });
    return response.data;
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    const response = await api.post('/auth/change-password', { currentPassword, newPassword });
    return response.data;
  },

  forgotPassword: async (email: string) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (token: string, newPassword: string) => {
    const response = await api.post('/auth/reset-password', { token, newPassword });
    return response.data;
  },

  me: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};
