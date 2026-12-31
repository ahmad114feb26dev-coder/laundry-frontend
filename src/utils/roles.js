export const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  RIDER: 'rider',
  ADMIN: 'admin',
});

export const DHA_PHASES = Object.freeze([1, 2, 3, 4]);

export const ROLE_LABELS = Object.freeze({
  [ROLES.CUSTOMER]: 'Customer',
  [ROLES.RIDER]: 'Rider',
  [ROLES.ADMIN]: 'Admin',
});

export function getDashboardPath(role) {
  switch (role) {
    case ROLES.ADMIN:
      return '/admin/dashboard';
    case ROLES.RIDER:
      return '/rider/dashboard';
    case ROLES.CUSTOMER:
      return '/customer/dashboard';
    default:
      return '/login';
  }
}

export function getProfilePath(role) {
  switch (role) {
    case ROLES.ADMIN:
      return '/admin/profile';
    case ROLES.RIDER:
      return '/rider/profile';
    case ROLES.CUSTOMER:
      return '/customer/profile';
    default:
      return '/login';
  }
}

export function formatDhaAddress(address) {
  if (!address) return 'No address saved';
  const parts = [
    address.houseNo ? `House ${address.houseNo}` : null,
    address.street || null,
    address.phase ? `DHA Phase ${address.phase}` : null,
  ].filter(Boolean);

  const base = parts.join(', ');
  return address.landmark ? `${base} (Near ${address.landmark})` : base;
}
