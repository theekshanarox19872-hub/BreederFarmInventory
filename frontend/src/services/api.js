import axios from 'axios';
import toast from 'react-hot-toast';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Handle different error statuses
      if (error.response.status === 401) {
        // Unauthorized - clear token and redirect to login
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
          toast.error('Session expired. Please login again.');
        }
      } else if (error.response.status === 403) {
        toast.error('You do not have permission to perform this action.');
      } else {
        const message = error.response.data?.message || 'An error occurred';
        toast.error(message);
      }
    } else if (error.request) {
      toast.error('Network error. Please check your connection.');
    } else {
      toast.error('An unexpected error occurred');
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (username, password) =>
    api.post('/auth/login', { username, password }).then((res) => res.data),
  register: (userData) => api.post('/auth/register', userData).then((res) => res.data),
  getProfile: () => api.get('/auth/profile').then((res) => res.data),
  changePassword: (currentPassword, newPassword) =>
    api.post('/auth/change-password', { currentPassword, newPassword }).then((res) => res.data),
};

// Items API
export const itemsAPI = {
  getAll: (params) => api.get('/items', { params }).then((res) => res.data),
  getById: (id) => api.get(`/items/${id}`).then((res) => res.data),
  create: (data) => api.post('/items', data).then((res) => res.data),
  update: (id, data) => api.put(`/items/${id}`, data).then((res) => res.data),
  delete: (id) => api.delete(`/items/${id}`).then((res) => res.data),
  getCategories: () => api.get('/items/categories/list').then((res) => res.data),
  getStockAlerts: (params) => api.get('/items/alerts/list', { params }).then((res) => res.data),
  markAlertRead: (id) => api.patch(`/items/alerts/${id}/read`).then((res) => res.data),
};

// Transactions API
export const transactionsAPI = {
  getAll: (params) => api.get('/transactions', { params }).then((res) => res.data),
  getById: (id) => api.get(`/transactions/${id}`).then((res) => res.data),
  create: (data) => api.post('/transactions', data).then((res) => res.data),
  getDashboardStats: () => api.get('/transactions/stats/dashboard').then((res) => res.data),
};

// Approvals API
export const approvalsAPI = {
  getAll: (params) => api.get('/approvals', { params }).then((res) => res.data),
  getById: (id) => api.get(`/approvals/${id}`).then((res) => res.data),
  approve: (id, reviewNotes) =>
    api.post(`/approvals/${id}/approve`, { review_notes: reviewNotes }).then((res) => res.data),
  reject: (id, reviewNotes) =>
    api.post(`/approvals/${id}/reject`, { review_notes: reviewNotes }).then((res) => res.data),
};

export default api;
