import { api } from './axios';

export async function registerApi(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data;
}

export async function loginApi(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data;
}

export async function refreshApi() {
  const { data } = await api.post('/auth/refresh');
  return data;
}

export async function logoutApi() {
  const { data } = await api.post('/auth/logout');
  return data;
}

export async function getMeApi() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function updateMeApi(payload) {
  const { data } = await api.patch('/auth/me', payload);
  return data;
}

export async function changePasswordApi(payload) {
  const { data } = await api.patch('/auth/change-password', payload);
  return data;
}
