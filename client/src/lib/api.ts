const TOKEN_KEY = 'crave_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function formatPHP(amount: number): string {
  return `₱${Math.round(amount).toLocaleString('en-PH')}`;
}

export const METRO_MANILA_PRESETS = [
  {
    label: 'BGC — One Serendra',
    address: 'Unit 18B, One Serendra, Bonifacio Global City, Taguig',
    lat: 14.5498,
    lng: 121.0545,
  },
  {
    label: 'Makati — Salcedo Village',
    address: '12F Leviste Residences, L.P. Leviste St, Salcedo Village, Makati',
    lat: 14.5594,
    lng: 121.0249,
  },
  {
    label: 'Ortigas — Emerald Ave',
    address: 'Suite 904, Strata 2000, F. Ortigas Jr. Rd, Ortigas Center, Pasig',
    lat: 14.5869,
    lng: 121.0622,
  },
  {
    label: 'Quezon City — Katipunan',
    address: 'Unit 22A, Blue Residences, Katipunan Ave, Quezon City',
    lat: 14.6352,
    lng: 121.0748,
  },
];

export const ORDER_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PLACED: { label: 'Order Placed', color: 'bg-amber-100 text-amber-800' },
  ACCEPTED: { label: 'Accepted by Kitchen', color: 'bg-blue-100 text-blue-800' },
  REJECTED: { label: 'Rejected', color: 'bg-red-100 text-red-800' },
  PREPARING: { label: 'Preparing Food', color: 'bg-orange-100 text-orange-800' },
  READY_FOR_PICKUP: { label: 'Ready for Pickup', color: 'bg-indigo-100 text-indigo-800' },
  RIDER_ASSIGNED: { label: 'Rider Assigned', color: 'bg-cyan-100 text-cyan-800' },
  ARRIVED_AT_RESTAURANT: { label: 'Rider at Restaurant', color: 'bg-teal-100 text-teal-800' },
  PICKED_UP: { label: 'Out for Delivery', color: 'bg-rose-100 text-rose-800' },
  DELIVERED: { label: 'Delivered', color: 'bg-emerald-100 text-emerald-800' },
};
