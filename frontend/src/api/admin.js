import axiosClient from './axiosClient';

export const openDayRequest = () => axiosClient.post('/day/open');
export const closeDayRequest = () => axiosClient.post('/day/close');
export const remainingBagsRequest = (dayId) => axiosClient.get(`/day/${dayId}/remaining`);
export const resolveRemainingRequest = (claimIds, action, reason) =>
  axiosClient.post('/day/resolve-remaining', { claimIds, action, reason });

export const searchClaimsRequest = (params) => axiosClient.get('/search', { params });
export const listLogsRequest = (params) => axiosClient.get('/logs', { params });

export const listUsersRequest = () => axiosClient.get('/users');
export const createUserRequest = (payload) => axiosClient.post('/users', payload);
export const updateUserRequest = (id, payload) => axiosClient.patch(`/users/${id}`, payload);

export const listCountersRequest = () => axiosClient.get('/admin/counters');
export const createCounterRequest = (payload) => axiosClient.post('/admin/counters', payload);
export const updateCounterRequest = (id, payload) => axiosClient.patch(`/admin/counters/${id}`, payload);

export const getSettingsRequest = () => axiosClient.get('/settings');
export const updateSettingsRequest = (payload) => axiosClient.put('/settings', payload);
