import axiosClient from './axiosClient';

export const getContactsApi = (params) => axiosClient.get('/contacts', { params });
export const getContactApi = (id) => axiosClient.get(`/contacts/${id}`);
export const createContactApi = (payload) => axiosClient.post('/contacts', payload);
export const updateContactApi = (id, payload) => axiosClient.put(`/contacts/${id}`, payload);
export const deleteContactApi = (id) => axiosClient.delete(`/contacts/${id}`);
export const exportContactsCsvApi = () =>
  axiosClient.get('/contacts/export/csv', { responseType: 'blob' });

export const getActivityLogsApi = (params) => axiosClient.get('/activity-logs', { params });
