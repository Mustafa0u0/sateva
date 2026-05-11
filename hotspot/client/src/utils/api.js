import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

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

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/admin/login';
    }
    
    // Don't automatically show error toasts - let components handle their own error messaging
    // const message = error.response?.data?.error || 'An error occurred';
    // toast.error(message);
    
    return Promise.reject(error);
  }
);

export const authAPI = {
  adminLogin: (credentials) => api.post('/auth/admin/login', credentials),
  redeemVoucher: (code) => api.post('/auth/redeem', { code }),
  getSession: () => api.get('/auth/me'),
  disconnect: () => api.post('/auth/disconnect'),
};

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  
  getPlans: () => api.get('/admin/plans'),
  createPlan: (plan) => api.post('/admin/plans', plan),
  updatePlan: (planId, plan) => api.put(`/admin/plans/${planId}`, plan),
  deletePlan: (planId) => api.delete(`/admin/plans/${planId}`),
  
  // WireGuard Peers Management (replaces users)
  getWgPeers: () => api.get('/admin/wg-peers'),
  createWgPeer: (peer) => api.post('/admin/wg-peers', peer),
  updateWgPeer: (peerId, peer) => api.put(`/admin/wg-peers/${peerId}`, peer),
  deleteWgPeer: (peerId) => api.delete(`/admin/wg-peers/${peerId}`),
  generateWGConfig: (peerId) => api.post(`/admin/wg-peers/${peerId}/config`),
  
  // Legacy user endpoints (kept for compatibility)
  getUsers: () => api.get('/admin/users'),
  createUser: (user) => api.post('/admin/users', user),
  deleteUser: (userId) => api.delete(`/admin/users/${userId}`),
  
  getVouchers: () => api.get('/admin/vouchers'),
  createVouchers: (data) => api.post('/admin/vouchers', data),
  updateVoucher: (voucherId, voucher) => api.put(`/admin/vouchers/${voucherId}`, voucher),
  deleteVoucher: (voucherId) => api.delete(`/admin/vouchers/${voucherId}`),
  disableVoucher: (voucherId) => api.patch(`/admin/vouchers/${voucherId}/disable`),
  
  getSessions: () => api.get('/admin/sessions'),
  updateSession: (sessionId, session) => api.put(`/admin/sessions/${sessionId}`, session),
  deleteSession: (sessionId) => api.delete(`/admin/sessions/${sessionId}`),
  kickSession: (sessionId) => api.post(`/admin/sessions/${sessionId}/kick`),
  
  getAuditLogs: () => api.get('/admin/audit-logs'),
  getMobileOverview: () => api.get('/admin/mobile/overview'),
  getMobileUsers: () => api.get('/admin/mobile/users'),
  getMobileDevices: () => api.get('/admin/mobile/devices'),
  getMobileOrders: () => api.get('/admin/mobile/orders'),
};

export default api;
