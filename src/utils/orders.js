export const ORDER_STATUS_META = Object.freeze({
  pending: { label: 'Pending', color: 'amber' },
  confirmed: { label: 'Confirmed', color: 'sky' },
  picked_up: { label: 'Picked Up', color: 'indigo' },
  processing: { label: 'Processing', color: 'indigo' },
  ready: { label: 'Ready', color: 'teal' },
  out_for_delivery: { label: 'Out for Delivery', color: 'teal' },
  delivered: { label: 'Delivered', color: 'emerald' },
  cancelled: { label: 'Cancelled', color: 'rose' },
});

export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  pending: ['confirmed', 'cancelled'],
  confirmed: ['picked_up', 'cancelled'],
  picked_up: ['processing'],
  processing: ['ready'],
  ready: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: [],
});

export const BILL_EDITABLE_STATUSES = Object.freeze(['picked_up', 'processing']);

export const ORDER_STATUS_FILTER_OPTIONS = Object.freeze([
  { value: 'all', label: 'All Orders' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'processing', label: 'Processing' },
  { value: 'ready', label: 'Ready' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
]);

export const ADMIN_ORDER_TABS = Object.freeze([
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'ready', label: 'Ready' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
]);

export const ORDER_TIMELINE_STEPS = Object.freeze([
  { key: 'pending', label: 'Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'processing', label: 'Processing' },
  { key: 'ready', label: 'Ready' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
]);

export const ACTIVE_ORDER_TERMINAL_STATUSES = Object.freeze(['delivered', 'cancelled']);

export function isActiveOrderStatus(status) {
  return Boolean(status) && !ACTIVE_ORDER_TERMINAL_STATUSES.includes(status);
}

export const TIME_SLOT_LABELS = Object.freeze({
  '9-12': '9:00 AM – 12:00 PM',
  '12-3': '12:00 PM – 3:00 PM',
  '3-6': '3:00 PM – 6:00 PM',
});

export function formatSlotLabel(slotId) {
  return TIME_SLOT_LABELS[slotId] || slotId;
}

export function formatPickupDate(dateStr) {
  if (!dateStr) return '—';
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-PK', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return '—';
  return new Intl.DateTimeFormat('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Karachi',
  }).format(dt);
}

export function buildDateOptions(todayStr, daysAhead = 7) {
  if (!todayStr) return [];
  const [year, month, day] = todayStr.split('-').map(Number);
  const startMs = Date.UTC(year, month - 1, day);
  const options = [];

  for (let offset = 0; offset <= daysAhead; offset += 1) {
    const dt = new Date(startMs + offset * 24 * 60 * 60 * 1000);
    const yyyy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    const value = `${yyyy}-${mm}-${dd}`;

    const dayLabel =
      offset === 0
        ? 'Today'
        : offset === 1
          ? 'Tomorrow'
          : new Intl.DateTimeFormat('en-PK', { weekday: 'short', timeZone: 'UTC' }).format(dt);

    const shortDate = new Intl.DateTimeFormat('en-PK', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }).format(dt);

    options.push({ value, dayLabel, shortDate });
  }

  return options;
}

const CART_KEY_PREFIX = 'dha_laundry_cart_v1';

function getCartStorageKey(userId) {
  return userId ? `${CART_KEY_PREFIX}_${userId}` : CART_KEY_PREFIX;
}

export function loadSavedCart(userId) {
  try {
    const raw = window.localStorage.getItem(getCartStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCart(userId, cartData) {
  try {
    window.localStorage.setItem(getCartStorageKey(userId), JSON.stringify(cartData));
  } catch {
    // Ignore storage errors
  }
}

export function clearSavedCart(userId) {
  try {
    window.localStorage.removeItem(getCartStorageKey(userId));
  } catch {
    // Ignore storage errors
  }
}

export function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
