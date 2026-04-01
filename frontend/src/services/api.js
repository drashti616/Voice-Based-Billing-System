import axios from 'axios';

// Use Vite proxy for reliable routing, otherwise use env var
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'ngrok-skip-browser-warning': 'true',
  }
});

// Auth endpoints
export const loginStaff = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

// Menu endpoints
export const getMenu = async () => {
  const response = await api.get('/menu');
  return response.data;
};

export const getAdminMenu = async () => {
  const response = await api.get('/menu/all');
  return response.data;
};

// Table endpoints
export const getTables = async () => {
  const response = await api.get('/tables');
  return response.data;
};

// Table merge endpoints
export const mergeTables = async (tableIds) => {
  const response = await api.post('/tables/merge', { tableIds });
  return response.data;
};

export const unmergeTables = async (groupId) => {
  const response = await api.post('/tables/unmerge', { groupId });
  return response.data;
};

// Bills endpoints
export const getBills = async (date) => {
  const params = date ? { date } : {};
  const response = await api.get('/bills', { params });
  return response.data;
};

// Analytics endpoints
export const getDashboardAnalytics = async () => {
  const response = await api.get('/analytics/dashboard');
  return response.data;
};

// Category endpoints
export const getCategories = async () => {
  const response = await api.get('/categories');
  return response.data;
};

export const addCategory = async (name) => {
  const response = await api.post('/categories', { name });
  return response.data;
};

export const deleteCategory = async (id) => {
  const response = await api.delete(`/categories/${id}`);
  return response.data;
};

// Waiter endpoints
export const getWaiters = async () => {
  const response = await api.get('/waiters');
  return response.data;
};

export const createWaiter = async (name) => {
  const response = await api.post('/waiters', { name });
  return response.data;
};

export const deleteWaiter = async (id) => {
  const response = await api.delete(`/waiters/${id}`);
  return response.data;
};

export const regenerateWaiterToken = async (id) => {
  const response = await api.post(`/waiters/${id}/regenerate`);
  return response.data;
};

export const validateWaiterToken = async (token) => {
  const response = await api.get(`/waiters/validate/${token}`);
  return response.data;
};

// Staff endpoints
export const getStaff = async () => {
  const response = await api.get('/staff');
  return response.data;
};

export const createStaff = async (data) => {
  const response = await api.post('/staff', data);
  return response.data;
};

export const deleteStaff = async (id) => {
  const response = await api.delete(`/staff/${id}`);
  return response.data;
};

export default api;
