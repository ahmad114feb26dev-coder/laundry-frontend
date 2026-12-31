import { api } from './axios';

export async function getPublicServicesApi(params = {}) {
  const { data } = await api.get('/services', { params });
  return data;
}

export async function getAdminServicesApi(params = {}) {
  const { data } = await api.get('/admin/services', { params });
  return data;
}

export async function createServiceApi(payload) {
  const { data } = await api.post('/admin/services', payload);
  return data;
}

export async function updateServiceApi(serviceId, payload) {
  const { data } = await api.put(`/admin/services/${serviceId}`, payload);
  return data;
}

export async function updateServiceStatusApi(serviceId, isActive) {
  const { data } = await api.patch(`/admin/services/${serviceId}/status`, { isActive });
  return data;
}

export async function deleteServiceApi(serviceId) {
  const { data } = await api.delete(`/admin/services/${serviceId}`);
  return data;
}

export async function uploadServiceImageApi(imageData) {
  const { data } = await api.post('/admin/services/upload-image', { imageData });
  return data;
}
