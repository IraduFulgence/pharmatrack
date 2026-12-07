import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2, User, KeyRound, Users, ChevronRight } from 'lucide-react';
import { patientService } from '../../services/patientService';
import { PATIENT_DASHBOARD, actingSession } from '../../utils/patient';
import CompleteProfileForm from '../../components/patient/CompleteProfileForm';

const HOUSEHOLD_ROLE = { FAMILY_HEAD: 'Family head', SPOUSE: 'Spouse', OTHER_ADULT: 'Other adult' };
const GENDER = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' };

const inputClass =
  'w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55] disabled:opacity-60';

const Row = ({ label, value }) => (
  <div className="flex justify-between gap-4 py-2.5 text-sm border-b border-gray-100 dark:border-gray-800 last:border-0">
    <span className="text-gray-500">{label}</span>
    <span className="font-medium text-gray-900 dark:text-white text-right">{value || '—'}</span>
  </div>
);

const Message = ({ message }) =>
  message ? (
    <p
      className={`text-sm ${message.type === 'error' ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-300'}`}
      role={message.type === 'error' ? 'alert' : 'status'}
    >
      {message.text}
    </p>
  ) : null;

const PatientProfile = () => {
  const { t } = useTranslation();
  const actingFor = actingSession.current();
  const { markProfileComplete } = useOutletContext() || {};
  const [profile, setProfile] = useState(null);
  const [loadError, setLoadError] = useState('');

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [savingContact, setSavingContact] = useState(false);
  const [contactMsg, setContactMsg] = useState(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await patientService.getProfile();
      setProfile(res.data);
      setEmail(res.data?.email || '');
      setPhone(res.data?.phoneNumber || '');
    } catch (err) {
      setLoadError(err.message || t('patient.profile.loadError', 'Could not load your profile.'));
    }
  }, [t]);

  useEffect(() => { load(); }, [load]);

  const saveContact = async (e) => {
    e.preventDefault();
    setContactMsg(null);
    const changes = {};
    if (email.trim() !== (profile.email || '')) changes.email = email.trim();
    if (phone.trim() !== (profile.phoneNumber || '')) changes.phoneNumber = phone.trim();
    if (!Object.keys(changes).length) {
      setContactMsg({ type: 'success', text: t('patient.profile.nothingChanged', 'Nothing changed.') });
      return;
    }
    setSavingContact(true);
    try {
      await patientService.updateProfile(changes);
      // Keep the details saved at login in step, so the header shows the new ones.
      try {
        const user = JSON.parse(localStorage.getItem('user')) || {};
        localStorage.setItem('user', JSON.stringify({ ...user, email: email.trim() || null, phoneNumber: phone.trim() }));
      } catch { /* ignore */ }
      await load();
      setContactMsg({ type: 'success', text: t('patient.profile.contactSaved', 'Contact details saved.') });
    } catch (err) {
      setContactMsg({ type: 'error', text: err.message || t('patient.profile.contactError', 'Could not save your details.') });
    } finally {
      setSavingContact(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword.length < 8) {
      setPasswordMsg({ type: 'error', text: t('patient.profile.passwordShort', 'The new password must be at least 8 characters.') });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: t('patient.profile.passwordMismatch', 'The new passwords do not match.') });
      return;
    }
    setSavingPassword(true);
    try {
      await patientService.updateProfile({ password: newPassword, currentPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg({ type: 'success', text: t('patient.profile.passwordChanged', 'Password changed.') });
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err.message || t('patient.profile.passwordError', 'Could not change your password.') });
    } finally {
      setSavingPassword(false);
    }
  };

  if (loadError) return <p className="max-w-3xl mx-auto text-sm text-red-600">{loadError}</p>;
  if (!profile) return <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" size={32} /></div>;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('patient.header.myProfile', 'My profile')}</h1>

      {actingFor && (
        <p className="rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 px-4 py-3 text-sm">
          {t('patient.profile.actingNote', "You are viewing {{name}}'s profile. Switch back to your own account to change account details.", { name: actingFor.fullName })}
        </p>
      )}

      {profile.profileComplete === false && !actingFor && (
        <CompleteProfileForm
          onDone={(updated) => {
            setProfile(updated);
            setPhone(updated?.phoneNumber || '');
            markProfileComplete?.();
          }}
        />
      )}

      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5">
        <h2 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white mb-2"><User size={18} className="text-[#007a55]" /> {t('patient.profile.personal', 'Personal details')}</h2>
        <Row label={t('patient.profile.fullName', 'Full name')} value={profile.fullName} />
        <Row label={t('patient.profile.dob', 'Date of birth')} value={profile.dateOfBirth} />
        <Row label={t('patient.profile.age', 'Age')} value={profile.age != null ? t('patient.profile.years', '{{count}} years', { count: profile.age }) : null} />
        <Row label={t('patient.profile.gender', 'Gender')} value={profile.gender ? t(`patient.profile.genderValue.${profile.gender}`, GENDER[profile.gender] || profile.gender) : null} />
        <Row label={t('patient.profile.nationalId', 'National ID')} value={profile.nationalId} />
        <Row label={t('patient.profile.householdRole', 'Household role')} value={profile.householdRole ? t(`patient.profile.household.${profile.householdRole}`, HOUSEHOLD_ROLE[profile.householdRole] || '') : null} />
        <p className="mt-3 text-xs text-gray-500">{t('patient.profile.correctNote', 'To correct your name, date of birth or national ID, contact PharmaTrack support.')}</p>
      </section>

      <Link
        to={`${PATIENT_DASHBOARD}/family`}
        className="flex items-center gap-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 hover:border-[#007a55]"
      >
        <Users size={20} className="text-[#007a55]" />
        <div className="flex-grow">
          <p className="font-semibold text-gray-900 dark:text-white">{t('patient.menu.family', 'My family')}</p>
          <p className="text-xs text-gray-500">
            {profile.canManageFamily ? t('patient.profile.familyManage', 'Add dependents, order for them and act for family members.') : t('patient.profile.familySee', 'See your family and invitations.')}
          </p>
        </div>
        <ChevronRight size={18} className="text-gray-400" />
      </Link>

      <form onSubmit={saveContact} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold text-gray-900 dark:text-white">{t('patient.profile.contact', 'Contact details')}</h2>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">{t('patient.profile.phone', 'Phone number')}</span>
          <input type="tel" className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+250788123456" disabled={!!actingFor} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">{t('patient.profile.email', 'Email (optional)')}</span>
          <input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} disabled={!!actingFor} />
        </label>
        <Message message={contactMsg} />
        <div className="flex justify-end">
          <button type="submit" disabled={savingContact || !!actingFor} className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646] disabled:opacity-60">
            {savingContact && <Loader2 size={16} className="animate-spin" />} {t('patient.profile.saveDetails', 'Save details')}
          </button>
        </div>
      </form>

      {profile.googleLinked && (
        <p className="rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-4 py-3 text-sm">
          {profile.hasPassword
            ? t('patient.profile.googleAndPassword', 'You can sign in with Google or with your password.')
            : t('patient.profile.googleOnly', 'You sign in with Google. To also sign in with a password, use "Forgot password" on the login page.')}
        </p>
      )}

      {profile.hasPassword !== false && (
      <form onSubmit={savePassword} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
        <h2 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white"><KeyRound size={18} className="text-[#007a55]" /> {t('patient.profile.changePassword', 'Change password')}</h2>
        <input type="password" autoComplete="current-password" className={inputClass} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder={t('patient.profile.currentPassword', 'Current password')} aria-label={t('patient.profile.currentPassword', 'Current password')} required disabled={!!actingFor} />
        <div className="grid sm:grid-cols-2 gap-3">
          <input type="password" autoComplete="new-password" className={inputClass} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={t('patient.profile.newPasswordHint', 'New password (8+ characters)')} aria-label={t('patient.profile.newPassword', 'New password')} required minLength={8} disabled={!!actingFor} />
          <input type="password" autoComplete="new-password" className={inputClass} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder={t('patient.profile.repeatPassword', 'Repeat new password')} aria-label={t('patient.profile.repeatPassword', 'Repeat new password')} required disabled={!!actingFor} />
        </div>
        <Message message={passwordMsg} />
        <div className="flex justify-end">
          <button type="submit" disabled={savingPassword || !!actingFor} className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646] disabled:opacity-60">
            {savingPassword && <Loader2 size={16} className="animate-spin" />} {t('patient.profile.changePassword', 'Change password')}

          </button>
        </div>
      </form>
      )}

    </div>
  );
};

export default PatientProfile;
