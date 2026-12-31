import { api } from './axios';

export async function getAdminOrderStatsApi() {
  const { data } = await api.get('/admin/orders/stats');
  return data;
}

export async function getAdminOrdersApi(params = {}) {
  const { data } = await api.get('/admin/orders', { params });
  return data;
}

export async function getAdminOrderByIdApi(orderId) {
  const { data } = await api.get(`/admin/orders/${orderId}`);
  return data;
}

export async function updateAdminOrderStatusApi(orderId, payload) {
  const { data } = await api.put(`/admin/orders/${orderId}/status`, payload);
  return data;
}

export async function editAdminOrderBillApi(orderId, payload) {
  const { data } = await api.put(`/admin/orders/${orderId}/bill`, payload);
  return data;
}

export async function updateAdminOrderPaymentApi(orderId, payload) {
  const { data } = await api.patch(`/admin/orders/${orderId}/payment`, payload);
  return data;
}

export async function assignRiderToOrderApi(orderId, payload) {
  const { data } = await api.put(`/admin/orders/${orderId}/assign-rider`, payload);
  return data;
}

export async function getRiderCashSummaryApi(params = {}) {
  const { data } = await api.get('/admin/orders/rider-cash-summary', { params });
  return data;
}
