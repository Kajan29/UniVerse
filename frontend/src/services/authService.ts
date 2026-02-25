// TODO: Implement Auth service
import api from './api';

export const authService = {
  login: async (email: string, password: string, userType: string) => {
    // TODO: Implement login API call
    const response = await api.post('/auth/login', { email, password, userType });
    return response.data;
  },

  register: async (data: any) => {
    // TODO: Implement register API call
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  logout: async () => {
    // TODO: Implement logout API call
    await api.post('/auth/logout');
  },

  refreshToken: async () => {
    // TODO: Implement token refresh
    const response = await api.post('/auth/refresh-token');
    return response.data;
  },
};
