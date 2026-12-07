import React, { useState } from 'react';
import { Pill } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ageFromDob, guestDob } from '../../utils/guestAge';

/**
 * Asked once, when a guest starts browsing. The reason given is the true, general one:
 * it is not tied to any particular medicine.
 */
const GuestAgeGate = ({ onDone }) => {
  const { t } = useTranslation();
  const [dob, setDob] = useState('');
  const [error, setError] = useState('');
  const today = new Date().toISOString().slice(0, 10);

  const save = (e) => {
    e.preventDefault();
    if (ageFromDob(dob) === null || dob > today) {
      setError(t('guest.age.invalid', 'Enter a valid date of birth.'));
      return;
    }
    guestDob.set(dob);
    onDone();
  };

  const skip = () => {
    guestDob.skip();
    onDone();
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="guest-age-title">
      <form onSubmit={save} className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-6 space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#e6f4ef] text-[#007a55] flex items-center justify-center">
          <Pill size={24} />
        </div>
        <div>
          <h2 id="guest-age-title" className="text-lg font-bold text-gray-900 dark:text-white">{t('guest.age.title', 'Welcome to PharmaTrack')}</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
            {t('guest.age.reason', 'Your date of birth helps us show medicines suitable for you. It stays on this device.')}
          </p>
        </div>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">{t('patient.profile.dob', 'Date of birth')}</span>
          <input
            type="date"
            value={dob}
            max={today}
            onChange={(e) => setDob(e.target.value)}
            required
            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55]"
          />
        </label>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={skip} className="flex-1 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
            {t('guest.age.notNow', 'Not now')}
          </button>
          <button type="submit" className="flex-1 py-2.5 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646]">
            {t('guest.age.continue', 'Continue')}

          </button>
        </div>
      </form>
    </div>
  );
};

export default GuestAgeGate;
