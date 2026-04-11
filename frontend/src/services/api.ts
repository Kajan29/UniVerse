import axios from 'axios';

type RefreshTokenResponse = {
  accessToken?: string;
  refreshToken?: string;
  data?: {
    accessToken?: string;
    refreshToken?: string;
  };
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

const clearSessionAndRedirectToLogin = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  localStorage.removeItem('authSessionExpiresAt');
  window.location.href = '/login';
};

const extractTokenPair = (payload: RefreshTokenResponse | undefined) => {
  const tokenContainer = payload?.data ?? payload;

  return {
    accessToken: tokenContainer?.accessToken,
    refreshToken: tokenContainer?.refreshToken,
  };
};

// Request interceptor for adding auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for handling errors and token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const requestUrl = String(originalRequest?.url || '');
    const isAuthRequest = requestUrl.includes('/auth/login')
      || requestUrl.includes('/auth/register')
      || requestUrl.includes('/auth/forgot-password')
      || requestUrl.includes('/auth/verify-reset-otp')
      || requestUrl.includes('/auth/reset-password')
      || requestUrl.includes('/auth/refresh-token');

    if (isAuthRequest) {
      return Promise.reject(error);
    }

    // If 401 and not already retried, try refreshing
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');

      if (refreshToken) {
        try {
          const res = await api.post<RefreshTokenResponse>('/auth/refresh-token', { refreshToken });
          const { accessToken, refreshToken: newRefreshToken } = extractTokenPair(res.data);

          if (!accessToken) {
            throw new Error('Missing access token in refresh response');
          }

          localStorage.setItem('accessToken', accessToken);
          if (newRefreshToken) {
            localStorage.setItem('refreshToken', newRefreshToken);
          }

          originalRequest.headers = originalRequest.headers ?? {};
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          // Refresh failed — clear session
          clearSessionAndRedirectToLogin();
        }
      } else {
        clearSessionAndRedirectToLogin();
      }
    }

    return Promise.reject(error);
  }
);

export default api;
