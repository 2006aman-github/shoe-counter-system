import axiosClient from './axiosClient';

export const loginRequest = (username, password) =>
  axiosClient.post('/auth/login', { username, password });

export const logoutRequest = () => axiosClient.post('/auth/logout');

export const logoutAllRequest = () => axiosClient.post('/auth/logout-all');

export const meRequest = () => axiosClient.get('/auth/me');
