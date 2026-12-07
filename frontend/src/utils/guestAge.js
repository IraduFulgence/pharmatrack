// A guest's date of birth, asked once when they start browsing ("helps us show medicines
// suitable for you"). It stays in this browser only and is never sent to the server.
// It can't be verified: the real age check happens on the account (national ID date of birth)
// when ordering.

const KEY = 'guestDob';
const SKIPPED = 'guestDobSkipped';

const read = (store, key) => {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
};

export const guestDob = {
  get: () => read(localStorage, KEY),
  set: (isoDate) => {
    try {
      localStorage.setItem(KEY, isoDate);
      sessionStorage.removeItem(SKIPPED);
    } catch { /* storage blocked: asked again next time */ }
  },
  /** Skipped for this visit: age-limited medicines then ask for it. */
  skip: () => {
    try {
      sessionStorage.setItem(SKIPPED, '1');
    } catch { /* ignore */ }
  },
  skipped: () => read(sessionStorage, SKIPPED) === '1',
};

/** Whole years on today's date (birthday not yet reached this year = one less). */
export const ageFromDob = (isoDate) => {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
  return age >= 0 && age < 130 ? age : null;
};

/** 'ok', 'unsuitable' (outside the medicine's age limits) or 'unknown' (limited, age not given). */
export const ageSuitability = (medicine, age) => {
  const min = medicine.min_age_years == null ? null : Number(medicine.min_age_years);
  const max = medicine.max_age_years == null ? null : Number(medicine.max_age_years);
  if (min === null && max === null) return 'ok';
  if (age == null) return 'unknown';
  if ((min !== null && age < min) || (max !== null && age > max)) return 'unsuitable';
  return 'ok';
};

/** Where to go after logging in (set when a guest taps "Log in" or "Create account"). */
export const afterLogin = {
  set: (path) => {
    try {
      sessionStorage.setItem('afterLogin', path);
    } catch { /* ignore */ }
  },
  /** Returns the saved patient page (and forgets it), or null. */
  take: () => {
    const path = read(sessionStorage, 'afterLogin');
    try {
      sessionStorage.removeItem('afterLogin');
    } catch { /* ignore */ }
    return path && path.startsWith('/patient/dashboard') ? path : null;
  },
};
