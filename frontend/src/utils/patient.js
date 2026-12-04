import { API_BASE_URL } from './api';

export const PATIENT_DASHBOARD = '/patient/dashboard';

export const formatRwf = (n) => `${Number(n || 0).toLocaleString()} RWF`;

/** Full URL for an image path from the API, e.g. /medicines/12/image?v=ab12 (null when there is none). */
export const imageUrl = (path) => (path ? `${API_BASE_URL}${path}` : null);

/** "Paracetamol 500mg" without repeating the strength when the name already has it. */
export const medicineTitle = (m) =>
  m.strength && !String(m.medicine_name || '').includes(m.strength)
    ? `${m.medicine_name} ${m.strength}`
    : m.medicine_name;

/** Who a medicine may be given to, e.g. "From 12 years". Null when there is no limit. */
export const ageLimitText = ({ min_age_years: min, max_age_years: max }) => {
  const lo = min == null ? null : Number(min);
  const hi = max == null ? null : Number(max);
  if (lo !== null && hi !== null) return `Ages ${lo}–${hi}`;
  if (lo !== null) return `From ${lo} years`;
  if (hi !== null) return `Up to ${hi} years`;
  return null;
};

export const ORDER_STATUS = {
  PENDING: { label: 'Waiting for pharmacy', className: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' },
  ACCEPTED: { label: 'Being prepared', className: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300' },
  READY_FOR_COLLECTION: { label: 'Ready for pickup', className: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300' },
  COMPLETED: { label: 'Collected', className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' },
  REJECTED: { label: 'Rejected', className: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300' },
  CANCELLED: { label: 'Cancelled', className: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' },
};

/** Orders still in progress (not finished one way or another). */
export const OPEN_STATUSES = ['PENDING', 'ACCEPTED', 'READY_FOR_COLLECTION'];

export const PAYMENT_LABEL = {
  CASH_ON_COLLECTION: 'Pay at the pharmacy',
  MOBILE_MONEY: 'Mobile Money',
};

export const formatDateTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

/** The signed-in user saved at login. */
export const currentUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || {};
  } catch {
    return {};
  }
};
