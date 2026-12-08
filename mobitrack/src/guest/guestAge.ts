import AsyncStorage from '@react-native-async-storage/async-storage';

// A guest's date of birth, asked once when they start browsing ("helps us show medicines
// suitable for you"). It stays on this phone and is never sent to the server. It can't be
// verified: the real age check is on the account (national ID date of birth) when ordering.

const KEY = 'guestDob';
let skippedThisSession = false;

export const guestDob = {
  get: async (): Promise<string | null> => {
    try {
      return await AsyncStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  set: async (isoDate: string) => {
    skippedThisSession = false;
    try {
      await AsyncStorage.setItem(KEY, isoDate);
    } catch {
      // Storage unavailable: asked again next time.
    }
  },
  /** "Not now": not asked again until the app restarts; age-limited medicines ask for it. */
  skip: () => {
    skippedThisSession = true;
  },
  skipped: () => skippedThisSession,
};

/** Whole years on today's date (birthday not yet reached this year = one less). */
export const ageFromDob = (isoDate?: string | null): number | null => {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
  return age >= 0 && age < 130 ? age : null;
};

export type Suitability = 'ok' | 'unsuitable' | 'unknown';

/** 'unknown' = the medicine has an age limit and the guest's age isn't known. */
export const ageSuitability = (
  medicine: { min_age_years?: number | null; max_age_years?: number | null },
  age: number | null,
): Suitability => {
  const min = medicine.min_age_years == null ? null : Number(medicine.min_age_years);
  const max = medicine.max_age_years == null ? null : Number(medicine.max_age_years);
  if (min === null && max === null) return 'ok';
  if (age === null) return 'unknown';
  if ((min !== null && age < min) || (max !== null && age > max)) return 'unsuitable';
  return 'ok';
};

/** The medicine a guest was looking at when they chose to log in or sign up. */
let pendingMedicineId: string | null = null;
export const afterLogin = {
  set: (medicineId: string | number) => {
    pendingMedicineId = String(medicineId);
  },
  /** Returns it once (and forgets it). */
  take: () => {
    const id = pendingMedicineId;
    pendingMedicineId = null;
    return id;
  },
};

export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
