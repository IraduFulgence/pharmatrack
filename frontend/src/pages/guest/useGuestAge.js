import { useState } from 'react';
import { ageFromDob, guestDob } from '../../utils/guestAge';

/**
 * The guest's age (from the date of birth kept in this browser) and whether to ask for it.
 * Asked once when they start browsing; "Not now" skips it for this visit.
 */
export const useGuestAge = () => {
  const [dob, setDob] = useState(() => guestDob.get());
  const [asking, setAsking] = useState(() => !guestDob.get() && !guestDob.skipped());

  return {
    age: ageFromDob(dob),
    asking,
    ask: () => setAsking(true),
    done: () => {
      setDob(guestDob.get());
      setAsking(false);
    },
  };
};

/** Logged-in patients use their dashboard instead (it has pharmacies, cart and ordering). */
export const isPatientSignedIn = () => {
  try {
    return Boolean(localStorage.getItem('token')) && JSON.parse(localStorage.getItem('user'))?.role === 'PATIENT';
  } catch {
    return false;
  }
};
