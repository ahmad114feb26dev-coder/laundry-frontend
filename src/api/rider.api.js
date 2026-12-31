import { api } from './axios';

export async function getRiderTasksApi(type = 'pickup') {
  const { data } = await api.get('/rider/tasks', { params: { type } });
  return data;
}

export async function markOrderPickedUpApi(orderId) {
  const { data } = await api.patch(`/rider/orders/${orderId}/picked-up`);
  return data;
}

export async function startOrderDeliveryApi(orderId) {
  const { data } = await api.patch(`/rider/orders/${orderId}/start-delivery`);
  return data;
}

export async function markOrderDeliveredApi(orderId, cashCollected) {
  const { data } = await api.patch(`/rider/orders/${orderId}/delivered`, { cashCollected });
  return data;
}

export async function reportFailedAttemptApi(orderId, reason) {
  const { data } = await api.patch(`/rider/orders/${orderId}/failed`, { reason });
  return data;
}
