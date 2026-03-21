import api from './api';
import type { AuthResponse } from '../types/user';

export const authService = {
  login: async (identifier: string, password: string): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', { identifier, password });
    // Backend wraps response as { message, data: { accessToken, ... } }
    return response.data.data ?? response.data;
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

  requestPasswordChangeOtp: async () => {
    const response = await api.post('/auth/change-password/request-otp');
    return response.data;
  },

  verifyPasswordChangeOtp: async (otpCode: string) => {
    const response = await api.post('/auth/change-password/verify-otp', { otpCode });
    return response.data;
  },

  changePasswordWithOtp: async (otpCode: string, newPassword: string, confirmPassword: string) => {
    const response = await api.post('/auth/change-password/with-otp', { otpCode, newPassword, confirmPassword });
    return response.data;
  },

  forgotPassword: async (email: string) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  verifyResetOtp: async (email: string, otpCode: string) => {
    const response = await api.post('/auth/verify-reset-otp', { email, otpCode });
    return response.data;
  },

  resetPassword: async (email: string, otpCode: string, newPassword: string) => {
    const response = await api.post('/auth/reset-password', { email, otpCode, newPassword });
    return response.data;
  },

  me: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};
