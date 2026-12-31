import { api } from './axios';

export async function getUsersApi(params = {}) {
  const { data } = await api.get('/admin/users', { params });
  return data;
}

export async function createRiderApi(payload) {
  const { data } = await api.post('/admin/riders', payload);
  return data;
}

export async function updateUserStatusApi(userId, isActive) {
  const { data } = await api.patch(`/admin/users/${userId}/status`, { isActive });
  return data;
}

export async function resetUserPasswordApi(userId, newPassword) {
  const { data } = await api.patch(`/admin/users/${userId}/password`, { newPassword });
  return data;
}
