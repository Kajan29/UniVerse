// TODO: Implement API client configuration
import axios from 'axios';

const api = axios.create({
  baseURL: "http://localhost:5001/api",
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for adding auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for handling errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // TODO: Handle token refresh
    return Promise.reject(error);
  }
);

export default api;
