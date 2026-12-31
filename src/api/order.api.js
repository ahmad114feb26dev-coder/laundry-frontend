import { api } from './axios';

export async function getTimeSlotsApi(date) {
  const params = date ? { date } : {};
  const { data } = await api.get('/time-slots', { params });
  return data;
}

export async function createOrderApi(payload, idempotencyKey) {
  const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {};
  const { data } = await api.post('/orders', payload, { headers });
  return data;
}

export async function getMyOrdersApi(params = {}) {
  const { data } = await api.get('/orders/my', { params });
  return data;
}

export async function getOrderByIdApi(orderId) {
  const { data } = await api.get(`/orders/${orderId}`);
  return data;
}

export async function cancelOrderApi(orderId) {
  const { data } = await api.patch(`/orders/${orderId}/cancel`);
  return data;
}
