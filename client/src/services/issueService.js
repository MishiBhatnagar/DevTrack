import api from './api';

const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null));

export const authService = {
  login: (body) => api.post('/auth/login', body).then((r) => r.data.data),
  register: (body) => api.post('/auth/register', body).then((r) => r.data.data),
  me: () => api.get('/auth/me').then((r) => r.data.data.user),
};

export const issueService = {
  list: (params = {}) => api.get('/issues', { params: clean(params) }).then((r) => r.data.data),
  get: (id) => api.get(`/issues/${id}`).then((r) => r.data.data),
  create: (body) => api.post('/issues', body).then((r) => r.data.data),
  update: (id, body) => api.put(`/issues/${id}`, body).then((r) => r.data.data),
  updateStatus: (id, status) => api.patch(`/issues/${id}/status`, { status }).then((r) => r.data.data),
  remove: (id) => api.delete(`/issues/${id}`).then((r) => r.data),
};

export const dashboardService = {
  stats: () => api.get('/dashboard/stats').then((r) => r.data.data),
};
