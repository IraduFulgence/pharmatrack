import { useCallback, useEffect, useState } from 'react';
import { ageFromDob, guestDob } from './guestAge';

/** The guest's age from the date of birth kept on the phone, and whether to ask for it now. */
export function useGuestAge() {
  const [dob, setDob] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    guestDob.get().then((value) => {
      setDob(value);
      setAsking(!value && !guestDob.skipped());
      setLoaded(true);
    });
  }, []);

  const done = useCallback(async () => {
    setDob(await guestDob.get());
    setAsking(false);
  }, []);

  return { age: ageFromDob(dob), loaded, asking, ask: () => setAsking(true), done };
}
