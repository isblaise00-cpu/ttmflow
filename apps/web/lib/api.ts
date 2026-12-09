import axios, { type AxiosError } from 'axios';
import { API_URL } from './constants';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Injecter le token JWT dans chaque requête
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Gérer l'expiration du token
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as typeof error.config & { _retry?: boolean };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');

      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
          const { accessToken, refreshToken: newRefresh } = data.data;
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', newRefresh);
          originalRequest!.headers!.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest!);
        } catch {
          // Refresh échoué → déconnexion
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/auth/login';
        }
      }
    }

    // Extraire le message d'erreur du corps de la réponse serveur
    const serverMessage =
      (error.response?.data as { message?: string })?.message ||
      error.message;
    return Promise.reject(new Error(serverMessage));
  },
);

export default api;

// Helpers typés pour chaque ressource
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }).then((r) => r.data.data),
  register: (data: Record<string, string>) =>
    api.post('/auth/register', data).then((r) => r.data.data),
  refresh: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }).then((r) => r.data.data),
  me: () => api.get('/auth/me').then((r) => r.data.data),
};

export const projectsApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/projects', { params }).then((r) => r.data.data),
  get: (id: string) => api.get(`/projects/${id}`).then((r) => r.data.data),
  create: (data: Record<string, unknown>) =>
    api.post('/projects', data).then((r) => r.data.data),
  update: (id: string, data: Record<string, unknown>) =>
    api.patch(`/projects/${id}`, data).then((r) => r.data.data),
  submit: (id: string) =>
    api.post(`/projects/${id}/submit`).then((r) => r.data.data),
  archive: (id: string) =>
    api.post(`/projects/${id}/archive`).then((r) => r.data.data),
};

export const votesApi = {
  cast: (milestoneId: string, data: { decision: string; comment?: string }) =>
    api.post(`/milestones/${milestoneId}/votes`, data).then((r) => r.data.data),
  list: (milestoneId: string) =>
    api.get(`/milestones/${milestoneId}/votes`).then((r) => r.data.data),
  summary: (milestoneId: string) =>
    api.get(`/milestones/${milestoneId}/votes/summary`).then((r) => r.data.data),
};

export const notificationsApi = {
  list: () => api.get('/notifications').then((r) => r.data.data),
  markRead: (id: string) =>
    api.patch(`/notifications/${id}/read`).then((r) => r.data.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data.data),
};
