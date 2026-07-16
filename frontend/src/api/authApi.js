import axiosClient from './axiosClient';

export const signupApi = (payload) => axiosClient.post('/auth/signup', payload);
export const loginApi = (payload) => axiosClient.post('/auth/login', payload);
export const logoutApi = () => axiosClient.post('/auth/logout');
export const refreshTokenApi = () => axiosClient.post('/auth/refresh-token');
export const getMeApi = () => axiosClient.get('/auth/me');
