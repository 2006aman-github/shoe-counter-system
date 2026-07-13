import axiosClient from './axiosClient';

export const staffDashboardRequest = () => axiosClient.get('/dashboard/staff');
export const adminDashboardRequest = () => axiosClient.get('/dashboard/admin');
export const currentDayRequest = () => axiosClient.get('/day/current');
