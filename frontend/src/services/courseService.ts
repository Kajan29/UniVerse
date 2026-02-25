// TODO: Implement Course service
import api from './api';

export const courseService = {
  getAll: async () => {
    const response = await api.get('/course');
    return response.data;
  },

  getById: async (id: number) => {
    const response = await api.get(`/course/${id}`);
    return response.data;
  },

  create: async (data: any) => {
    const response = await api.post('/course', data);
    return response.data;
  },

  update: async (id: number, data: any) => {
    const response = await api.put(`/course/${id}`, data);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/course/${id}`);
    return response.data;
  },

  getStudents: async (id: number) => {
    const response = await api.get(`/course/${id}/students`);
    return response.data;
  },
};
