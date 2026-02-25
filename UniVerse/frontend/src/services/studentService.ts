// TODO: Implement Student service
import api from './api';

export const studentService = {
  getAll: async () => {
    const response = await api.get('/student');
    return response.data;
  },

  getById: async (id: number) => {
    const response = await api.get(`/student/${id}`);
    return response.data;
  },

  create: async (data: any) => {
    const response = await api.post('/student', data);
    return response.data;
  },

  update: async (id: number, data: any) => {
    const response = await api.put(`/student/${id}`, data);
    return response.data;
  },

  getCourses: async (id: number) => {
    const response = await api.get(`/student/${id}/courses`);
    return response.data;
  },

  getGrades: async (id: number) => {
    const response = await api.get(`/student/${id}/grades`);
    return response.data;
  },

  getAttendance: async (id: number) => {
    const response = await api.get(`/student/${id}/attendance`);
    return response.data;
  },
};
