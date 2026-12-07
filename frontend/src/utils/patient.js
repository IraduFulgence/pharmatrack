import { API_BASE_URL } from './api';
import i18n from '../i18n';

const tr = (key, fallback, options) => i18n.t(key, fallback, options);

/** Labels looked up in the current language each time they are read. */
const translatedLabels = (prefix, english) => {
  const out = {};
  for (const [code, text] of Object.entries(english)) {
    Object.defineProperty(out, code, { enumerable: true, get: () => tr(`${prefix}.${code}`, text) });
  }
  return out;
};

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
  if (lo !== null && hi !== null) return tr('patient.age.range', 'Ages {{min}}–{{max}}', { min: lo, max: hi });
  if (lo !== null) return tr('patient.age.from', 'From {{min}} years', { min: lo });
  if (hi !== null) return tr('patient.age.upTo', 'Up to {{max}} years', { max: hi });
  return null;
};

export const ORDER_STATUS = {
  PENDING: { get label() { return tr('patient.orderStatus.PENDING', 'Waiting for pharmacy'); }, className: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' },
  ACCEPTED: { get label() { return tr('patient.orderStatus.ACCEPTED', 'Being prepared'); }, className: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300' },
  READY_FOR_COLLECTION: { get label() { return tr('patient.orderStatus.READY_FOR_COLLECTION', 'Ready for pickup'); }, className: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300' },
  COMPLETED: { get label() { return tr('patient.orderStatus.COMPLETED', 'Collected'); }, className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' },
  REJECTED: { get label() { return tr('patient.orderStatus.REJECTED', 'Rejected'); }, className: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300' },
  CANCELLED: { get label() { return tr('patient.orderStatus.CANCELLED', 'Cancelled'); }, className: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' },
};

/** Orders still in progress (not finished one way or another). */
export const OPEN_STATUSES = ['PENDING', 'ACCEPTED', 'READY_FOR_COLLECTION'];

export const PAYMENT_LABEL = translatedLabels('patient.payment', {
  CASH_ON_COLLECTION: 'Pay at the pharmacy',
  MOBILE_MONEY: 'Mobile Money',
});

export const formatDateTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

/** Kigali city centre: where the map starts when the browser won't share a location. */
export const KIGALI = { latitude: -1.9441, longitude: 30.0619 };

/** "450 m" or "2.3 km". */
export const formatKm = (km) => {
  const n = Number(km);
  if (!Number.isFinite(n)) return '';
  return n < 1 ? `${Math.max(10, Math.round((n * 1000) / 10) * 10)} m` : `${n.toFixed(1)} km`;
};

export const formatMinutes = (min) => {
  const m = Math.max(1, Math.round(Number(min) || 0));
  return m < 60
    ? tr('patient.time.minutes', '{{m}} min', { m })
    : tr('patient.time.hoursMinutes', '{{h}} h {{m}} min', { h: Math.floor(m / 60), m: m % 60 });
};

/** Turn-by-turn wording per OpenRouteService step type. */
const MANEUVERS = translatedLabels('patient.nav', {
  0: 'Turn left', 1: 'Turn right', 2: 'Turn sharp left', 3: 'Turn sharp right', 4: 'Bear left',
  5: 'Bear right', 6: 'Continue straight', 7: 'Enter the roundabout', 8: 'Exit the roundabout',
  9: 'Make a U-turn', 10: 'Arrive at the pharmacy', 11: 'Head off', 12: 'Keep left', 13: 'Keep right',
});

export const describeStep = (step) => {
  if (step.type === 7 && step.exit_number) return tr('patient.nav.roundaboutExit', 'At the roundabout, take exit {{exit}}', { exit: step.exit_number });
  const action = MANEUVERS[step.type] || step.instruction;
  return step.name && step.type !== 10 && MANEUVERS[step.type] ? tr('patient.nav.onto', '{{action}} onto {{street}}', { action, street: step.name }) : action;
};

/** Link that opens Google Maps directions in a new tab (backup; no API key needed). */
export const externalDirectionsUrl = (to) =>
  `https://www.google.com/maps/dir/?api=1&destination=${to.latitude},${to.longitude}`;

const CHAT_SEEN = 'patientChatSeen';

/**
 * When the patient last opened each conversation (this browser only), so pharmacy replies
 * that came in since can be shown as unread.
 */
export const chatSeen = {
  all: () => {
    try {
      return JSON.parse(localStorage.getItem(CHAT_SEEN)) || {};
    } catch {
      return {};
    }
  },
  mark: (chatId, at) => {
    try {
      const seen = chatSeen.all();
      seen[chatId] = at || new Date().toISOString();
      localStorage.setItem(CHAT_SEEN, JSON.stringify(seen));
    } catch { /* storage blocked: everything just shows as read */ }
  },
  /** The pharmacy wrote last, after the patient last looked. */
  isUnread: (chat, seen = chatSeen.all()) =>
    chat.last_sender_role === 'PHARMACY'
    && !!chat.last_message_at
    && (!seen[chat.chat_id] || new Date(chat.last_message_at) > new Date(seen[chat.chat_id])),
};

export const formatChatTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

const RX_DRAFT = 'patientRxDraft';

/**
 * The prescription the patient just looked up, so checkout can fill in its number and order
 * for the right family member. Kept for this browser tab only.
 */
export const rxDraft = {
  get: () => {
    try {
      return JSON.parse(sessionStorage.getItem(RX_DRAFT)) || null;
    } catch {
      return null;
    }
  },
  set: (reference, forPatientId = null) => {
    try {
      sessionStorage.setItem(RX_DRAFT, JSON.stringify({ reference, forPatientId }));
    } catch { /* storage blocked: the patient types it at checkout */ }
  },
  clear: () => {
    try {
      sessionStorage.removeItem(RX_DRAFT);
    } catch { /* ignore */ }
  },
};

// Acting for a family member: the manager's own session is put aside and restored later.
const OWNER_TOKEN = 'ownerToken';
const OWNER_USER = 'ownerUser';
const ACTING_FOR = 'actingFor';

export const actingSession = {
  /** Switch to a family member with the token from POST /family/members/:id/act. */
  start: ({ token, user }, member) => {
    // Keep your own session, unless you are already acting for someone (then it's saved already).
    // Anything else saved earlier is stale and is replaced by the current login.
    if (!actingSession.current()) {
      localStorage.setItem(OWNER_TOKEN, localStorage.getItem('token') || '');
      localStorage.setItem(OWNER_USER, localStorage.getItem('user') || '');
    }
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem(ACTING_FOR, JSON.stringify({ patientId: member.patientId, fullName: member.fullName }));
  },

  /** Back to your own account. */
  stop: () => {
    const token = localStorage.getItem(OWNER_TOKEN);
    const user = localStorage.getItem(OWNER_USER);
    if (token) localStorage.setItem('token', token);
    if (user) localStorage.setItem('user', user);
    actingSession.clear();
  },

  /** Who you're acting for, or null when using your own account. */
  current: () => {
    try {
      const acting = JSON.parse(localStorage.getItem(ACTING_FOR));
      const user = JSON.parse(localStorage.getItem('user'));
      // Only if the signed-in user really is that member (not left over from an old session).
      if (!acting || !localStorage.getItem(OWNER_TOKEN) || Number(user?.id) !== Number(acting.patientId)) return null;
      return acting;
    } catch {
      return null;
    }
  },

  clear: () => {
    localStorage.removeItem(OWNER_TOKEN);
    localStorage.removeItem(OWNER_USER);
    localStorage.removeItem(ACTING_FOR);
  },
};

export const RELATIONSHIP_LABEL = translatedLabels('patient.relationship', {
  HEAD: 'Head of family',
  SPOUSE: 'Spouse',
  CHILD: 'Child',
  PARENT: 'Parent',
  SIBLING: 'Sibling',
  OTHER: 'Other relative',
});

/** The signed-in user saved at login. */
export const currentUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || {};
  } catch {
    return {};
  }
};
