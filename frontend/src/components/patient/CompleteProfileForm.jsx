import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, UserCheck } from 'lucide-react';
import { patientService } from '../../services/patientService';

const inputClass =
  'w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55]';

const Field = ({ label, hint, children }) => (
  <label className="block space-y-1">
    <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-gray-500">{hint}</span>}
  </label>
);

/**
 * For accounts created with Google: the details sign-up normally asks for. Needed before the
 * first order (age limits use the date of birth). Same rules as sign-up: 18+, etc.
 */
const CompleteProfileForm = ({ onDone }) => {
  const { t } = useTranslation();
  const [form, setForm] = useState({ dateOfBirth: '', phoneNumber: '', gender: '', householdRole: '', nationalId: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const today = new Date().toISOString().slice(0, 10);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await patientService.completeProfile({
        dateOfBirth: form.dateOfBirth,
        phoneNumber: form.phoneNumber.trim(),
        gender: form.gender,
        householdRole: form.householdRole,
        ...(form.nationalId.trim() ? { nationalId: form.nationalId.trim() } : {}),
      });
      // Keep the details saved at login in step.
      try {
        const user = JSON.parse(localStorage.getItem('user')) || {};
        localStorage.setItem('user', JSON.stringify({ ...user, phoneNumber: form.phoneNumber.trim(), profileComplete: true }));
      } catch { /* ignore */ }
      onDone?.(res.data);
    } catch (err) {
      setError(err.message || t('patient.completeProfile.error', 'Could not save your details.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form id="complete-profile" onSubmit={save} className="bg-white dark:bg-gray-900 border-2 border-[#007a55]/40 rounded-2xl p-5 space-y-4">
      <div>
        <h2 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
          <UserCheck size={18} className="text-[#007a55]" /> {t('patient.completeProfile.title', 'Finish your profile')}
        </h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
          {t('patient.completeProfile.intro', 'Pharmacies need these details before you can order. Your date of birth is used to check which medicines suit you, and can only be changed later by PharmaTrack support.')}
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label={t('patient.profile.dob', 'Date of birth')}>
          <input type="date" className={inputClass} value={form.dateOfBirth} onChange={set('dateOfBirth')} max={today} required />
        </Field>
        <Field label={t('patient.profile.phone', 'Phone number')} hint={t('patient.family.phoneHint', 'International format, e.g. +250788123456')}>
          <input type="tel" className={inputClass} value={form.phoneNumber} onChange={set('phoneNumber')} placeholder="+250788123456" required pattern="^\+[1-9]\d{1,14}$" />
        </Field>
        <Field label={t('patient.profile.gender', 'Gender')}>
          <select className={inputClass} value={form.gender} onChange={set('gender')} required>
            <option value="" disabled>{t('patient.completeProfile.choose', 'Choose…')}</option>
            <option value="Female">{t('patient.profile.genderValue.FEMALE', 'Female')}</option>
            <option value="Male">{t('patient.profile.genderValue.MALE', 'Male')}</option>
            <option value="Other">{t('patient.profile.genderValue.OTHER', 'Other')}</option>
          </select>
        </Field>
        <Field label={t('patient.profile.householdRole', 'Household role')} hint={t('patient.completeProfile.roleHint', 'Family heads and spouses can add children and order for them.')}>
          <select className={inputClass} value={form.householdRole} onChange={set('householdRole')} required>
            <option value="" disabled>{t('patient.completeProfile.choose', 'Choose…')}</option>
            <option value="FAMILY_HEAD">{t('patient.profile.household.FAMILY_HEAD', 'Family head')}</option>
            <option value="SPOUSE">{t('patient.profile.household.SPOUSE', 'Spouse')}</option>
            <option value="OTHER_ADULT">{t('patient.profile.household.OTHER_ADULT', 'Other adult')}</option>
          </select>
        </Field>
        <Field label={t('patient.family.nationalIdOptional', 'National ID (optional)')} hint={t('patient.completeProfile.nidHint', '16 digits')}>
          <input className={inputClass} value={form.nationalId} onChange={set('nationalId')} inputMode="numeric" maxLength={16} pattern="^\d{16}$" />
        </Field>
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646] disabled:opacity-60">
          {saving && <Loader2 size={16} className="animate-spin" />} {t('patient.completeProfile.save', 'Save my details')}
        </button>
      </div>
    </form>
  );
};

export default CompleteProfileForm;
