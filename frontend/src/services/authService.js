import api from './api';

export const login = (credentials) => api.post('/auth/login', credentials);
export const logout = () => api.post('/auth/logout');
export const getMe = () => api.get('/auth/me');
export const changePassword = (data) => api.post('/auth/change-password', data);
export const forgotPassword = (email) => api.post('/auth/forgot-password', { email });
export const resetPassword = (data) => api.post('/auth/reset-password', data);
export const createEmployee = (formData) =>
  api.post('/auth/employees', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
export const getLoginHistory = (params) => api.get('/auth/login-history', { params });
