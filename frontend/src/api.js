import axios from 'axios';

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const api = axios.create({ baseURL: API_BASE, timeout: 20000 });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cbp_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401 && !String(error.config?.url || '').includes('/auth/')) {
    localStorage.removeItem('cbp_token');
    localStorage.removeItem('cbp_user');
    window.dispatchEvent(new Event('cbp:unauthorized'));
  }
  return Promise.reject(error);
});
export const getError = (error) => error.response?.data?.message || error.message || 'Something went wrong. Please try again.';
