import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Users, UserPlus, Mail, Loader2, Repeat, Pencil, Trash2, X, Check, LogOut, Shield,
} from 'lucide-react';
import { patientService } from '../../services/patientService';
import { PATIENT_DASHBOARD, RELATIONSHIP_LABEL, actingSession } from '../../utils/patient';

const MEMBER_RELATIONSHIPS = ['SPOUSE', 'CHILD', 'PARENT', 'SIBLING', 'OTHER'];
const EMPTY_DEPENDENT = { fullName: '', dateOfBirth: '', gender: 'Female', relationship: 'CHILD', phoneNumber: '', nationalId: '' };

const inputClass =
  'w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55]';

const Card = ({ children, className = '' }) => (
  <section className={`bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl ${className}`}>{children}</section>
);

const Field = ({ label, children, hint }) => (
  <label className="block space-y-1">
    <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-gray-500">{hint}</span>}
  </label>
);

/** Add a dependent, or edit one (managed profiles only). */
const DependentForm = ({ initial, onCancel, onSave, saving }) => {
  const { t } = useTranslation();
  const [form, setForm] = useState(initial);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          fullName: form.fullName.trim(),
          dateOfBirth: form.dateOfBirth,
          gender: form.gender,
          relationship: form.relationship,
          ...(form.phoneNumber.trim() ? { phoneNumber: form.phoneNumber.trim() } : {}),
          ...(form.nationalId.trim() ? { nationalId: form.nationalId.trim() } : {}),
        });
      }}
      className="grid sm:grid-cols-2 gap-3"
    >
      <Field label={t('patient.profile.fullName', 'Full name')}><input className={inputClass} value={form.fullName} onChange={set('fullName')} required minLength={3} /></Field>
      <Field label={t('patient.profile.dob', 'Date of birth')}><input type="date" className={inputClass} value={form.dateOfBirth} onChange={set('dateOfBirth')} max={today} required /></Field>
      <Field label={t('patient.profile.gender', 'Gender')}>
        <select className={inputClass} value={form.gender} onChange={set('gender')}>
          <option value="Female">{t('patient.profile.genderValue.FEMALE', 'Female')}</option>
          <option value="Male">{t('patient.profile.genderValue.MALE', 'Male')}</option>
          <option value="Other">{t('patient.profile.genderValue.OTHER', 'Other')}</option>
        </select>
      </Field>
      <Field label={t('patient.family.relationshipToYou', 'Relationship to you')}>
        <select className={inputClass} value={form.relationship} onChange={set('relationship')}>
          {MEMBER_RELATIONSHIPS.map((r) => <option key={r} value={r}>{RELATIONSHIP_LABEL[r]}</option>)}
        </select>
      </Field>
      <Field label={t('patient.family.phoneOptional', 'Phone (optional)')} hint={t('patient.family.phoneHint', 'International format, e.g. +250788123456')}>
        <input type="tel" className={inputClass} value={form.phoneNumber} onChange={set('phoneNumber')} placeholder="+250…" />
      </Field>
      <Field label={t('patient.family.nationalIdOptional', 'National ID (optional)')} hint={t('patient.family.nationalIdHint', '16 digits, for adults')}>
        <input className={inputClass} value={form.nationalId} onChange={set('nationalId')} inputMode="numeric" maxLength={16} />
      </Field>
      <div className="sm:col-span-2 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">{t('patient.common.cancel', 'Cancel')}</button>
        <button type="submit" disabled={saving} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646] disabled:opacity-60">
          {saving && <Loader2 size={16} className="animate-spin" />} {t('patient.common.save', 'Save')}
        </button>
      </div>
    </form>
  );
};

const Family = () => {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(null); // which action is running
  const [familyName, setFamilyName] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | member
  const [inviteId, setInviteId] = useState('');
  const [inviteRel, setInviteRel] = useState('SPOUSE');
  const actingFor = actingSession.current();

  const load = useCallback(async () => {
    try {
      const res = await patientService.getFamily();
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.message || t('patient.family.loadError', 'Could not load your family.'));
    }
  }, [t]);

  useEffect(() => { load(); }, [load]);

  /** Runs an action, shows its message, and reloads the family. */
  const run = async (key, action, successText) => {
    setBusy(key);
    setError('');
    setNotice('');
    try {
      const res = await action();
      setNotice(successText || res?.message || t('patient.common.done', 'Done.'));
      await load();
      return true;
    } catch (err) {
      setError(err.message || t('patient.common.genericError', 'Something went wrong.'));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const actFor = async (member) => {
    if (!window.confirm(t('patient.family.actConfirm', 'Act for {{name}}? Orders and prescriptions you handle will be theirs until you switch back.', { name: member.fullName }))) return;
    setBusy(`act-${member.patientId}`);
    try {
      const res = await patientService.actAs(member.patientId);
      actingSession.start(res.data, member);
      // Reload everything as the member.
      window.location.assign(PATIENT_DASHBOARD);
    } catch (err) {
      setError(err.message || t('patient.family.actError', 'Could not switch to this member.'));
      setBusy(null);
    }
  };

  const remove = (member, isSelf) => {
    const question = isSelf
      ? t('patient.family.leaveConfirm', 'Leave this family? Its managers will no longer have access to your account.')
      : member.isManagedProfile
        ? t('patient.family.removeManagedConfirm', 'Remove {{name}}? Their profile, which has no login of its own, will be removed from the family.', { name: member.fullName })
        : t('patient.family.removeConfirm', 'Remove {{name}} from the family? They keep their own account.', { name: member.fullName });
    if (!window.confirm(question)) return;
    run(`rm-${member.patientId}`, () => patientService.removeMember(member.patientId));
  };

  const saveDependent = async (payload) => {
    const ok = await run(
      'save',
      () => (editing === 'new' ? patientService.addDependent(payload) : patientService.updateMember(editing.patientId, payload)),
    );
    if (ok) setEditing(null);
  };

  const invite = async (e) => {
    e.preventDefault();
    const ok = await run('invite', () => patientService.invite(inviteId.trim(), inviteRel));
    if (ok) setInviteId('');
  };

  if (!data && !error) {
    return <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" size={32} /></div>;
  }

  const me = data?.me;
  const canManage = !!me?.canManage && !actingFor;
  const members = data?.members || [];
  const received = data?.receivedInvitations || [];

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('patient.menu.family', 'My family')}</h1>
        <p className="text-sm text-gray-500 mt-1">
          {t('patient.family.intro', 'Family heads and spouses can add children and dependents, order medicines for them, and act for any member.')}
        </p>
      </div>

      {actingFor && (
        <p className="rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 px-4 py-3 text-sm">
          {t('patient.family.actingNote', 'You are acting for {{name}}. Switch back to your own account to manage the family.', { name: actingFor.fullName })}
        </p>
      )}
      {error && <p className="rounded-xl bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 px-4 py-3 text-sm" role="alert">{error}</p>}
      {notice && <p className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 px-4 py-3 text-sm" role="status">{notice}</p>}

      {/* Invitations to join someone else's family */}
      {received.length > 0 && (
        <Card className="p-5 space-y-3">
          <h2 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white"><Mail size={18} className="text-[#007a55]" /> {t('patient.family.invitations', 'Invitations')}</h2>
          {received.map((inv) => (
            <div key={inv.invitationId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 dark:bg-gray-800 p-3">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                {inv.familyName
                  ? t('patient.family.invitedNamed', '{{who}} invited you to join “{{family}}” as {{role}}.', {
                    who: inv.invitedByName || t('patient.family.someone', 'Someone'),
                    family: inv.familyName,
                    role: RELATIONSHIP_LABEL[inv.relationship]?.toLowerCase() || t('patient.family.aMember', 'a member'),
                  })
                  : t('patient.family.invited', '{{who}} invited you to join their family as {{role}}.', {
                    who: inv.invitedByName || t('patient.family.someone', 'Someone'),
                    role: RELATIONSHIP_LABEL[inv.relationship]?.toLowerCase() || t('patient.family.aMember', 'a member'),
                  })}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => run(`inv-${inv.invitationId}`, () => patientService.respondToInvitation(inv.invitationId, false))}
                  disabled={busy !== null || !!actingFor}
                  className="px-3 py-1.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  {t('patient.family.decline', 'Decline')}
                </button>
                <button
                  onClick={() => window.confirm(t('patient.family.joinConfirm', 'Join this family? Its family head and spouse will be able to act for you.'))
                    && run(`inv-${inv.invitationId}`, () => patientService.respondToInvitation(inv.invitationId, true))}
                  disabled={busy !== null || !!actingFor}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646]"
                >
                  <Check size={16} /> {t('patient.family.join', 'Join')}
                </button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {!data?.family ? (
        <Card className="p-6 text-center">
          <Users size={44} className="mx-auto text-gray-300" />
          {data?.canCreate ? (
            <>
              <h2 className="mt-3 font-semibold text-gray-900 dark:text-white">{t('patient.family.createTitle', 'Create your family')}</h2>
              <p className="mt-1 text-sm text-gray-500">{t('patient.family.createHint', 'Then add your children and dependents, or invite your spouse.')}</p>
              <form
                onSubmit={(e) => { e.preventDefault(); run('create', () => patientService.createFamily(familyName.trim() || undefined)); }}
                className="mt-4 flex flex-col sm:flex-row gap-2 max-w-md mx-auto"
              >
                <input className={inputClass} value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder={t('patient.family.nameOptional', 'Family name (optional)')} aria-label={t('patient.family.name', 'Family name')} />
                <button type="submit" disabled={busy !== null || !!actingFor} className="px-5 py-2.5 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646] disabled:opacity-60 whitespace-nowrap">
                  {t('patient.family.create', 'Create family')}
                </button>
              </form>
            </>
          ) : (
            <p className="mt-3 text-sm text-gray-500">
              {t('patient.family.notInFamily', "You're not in a family yet. A family head or spouse can invite you; their invitation will appear here.")}
            </p>
          )}
        </Card>
      ) : (
        <>
          <Card>
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-gray-900 dark:text-white">{data.family.familyName || t('patient.family.family', 'Family')} · {members.length === 1 ? t('patient.family.oneMember', '1 member') : t('patient.family.members', '{{count}} members', { count: members.length })}</h2>
              {canManage && editing === null && (
                <button onClick={() => setEditing('new')} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#e6f4ef] text-[#007a55] dark:bg-[#007a55]/15 dark:text-[#34d399] text-sm font-semibold">
                  <UserPlus size={16} /> {t('patient.family.addDependent', 'Add a child or dependent')}
                </button>
              )}
            </div>

            {editing && (
              <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                    {editing === 'new' ? t('patient.family.addDependent', 'Add a child or dependent') : t('patient.family.edit', 'Edit {{name}}', { name: editing.fullName })}
                  </h3>
                  <button onClick={() => setEditing(null)} className="text-gray-400 hover:text-gray-600" aria-label={t('patient.common.close', 'Close')}><X size={18} /></button>
                </div>
                <DependentForm
                  key={editing === 'new' ? 'new' : editing.patientId}
                  initial={editing === 'new' ? EMPTY_DEPENDENT : {
                    fullName: editing.fullName || '',
                    dateOfBirth: editing.dateOfBirth || '',
                    gender: editing.gender || 'Female',
                    relationship: editing.relationship === 'HEAD' ? 'OTHER' : editing.relationship,
                    phoneNumber: editing.phoneNumber || '',
                    nationalId: editing.nationalId || '',
                  }}
                  saving={busy === 'save'}
                  onCancel={() => setEditing(null)}
                  onSave={saveDependent}
                />
              </div>
            )}

            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {members.map((m) => {
                const isSelf = m.patientId === me?.patientId;
                return (
                  <li key={m.patientId} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="min-w-0 flex-grow">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {m.fullName}{isSelf && <span className="text-gray-500 font-normal"> {t('patient.family.you', '(you)')}</span>}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">{RELATIONSHIP_LABEL[m.relationship] || m.relationship}</span>
                        {m.age != null && <span className="text-gray-500">{t('patient.profile.years', '{{count}} years', { count: m.age })}</span>}
                        {m.canManage && <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e6f4ef] text-[#007a55] dark:bg-[#007a55]/15 dark:text-[#34d399]"><Shield size={11} /> {t('patient.family.manager', 'Manager')}</span>}
                        <span className="text-gray-500">{m.isManagedProfile ? t('patient.family.managedProfile', 'Managed profile') : t('patient.family.ownAccount', 'Own account')}</span>
                      </div>
                    </div>
                    {canManage && !isSelf && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => actFor(m)}
                          disabled={busy !== null}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646] disabled:opacity-60"
                        >
                          {busy === `act-${m.patientId}` ? <Loader2 size={16} className="animate-spin" /> : <Repeat size={16} />} {t('patient.family.actFor', 'Act for')}
                        </button>
                        {m.isManagedProfile && (
                          <button onClick={() => setEditing(m)} className="p-2 rounded-lg text-[#007a55] hover:bg-[#e6f4ef] dark:hover:bg-[#007a55]/15" aria-label={t('patient.family.edit', 'Edit {{name}}', { name: m.fullName })}>
                            <Pencil size={16} />
                          </button>
                        )}
                        {m.patientId !== data.family.createdBy && (
                          <button onClick={() => remove(m, false)} disabled={busy !== null} className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10" aria-label={t('patient.cart.remove', 'Remove {{name}}', { name: m.fullName })}>
                            {busy === `rm-${m.patientId}` ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>

          {canManage && (
            <Card className="p-5 space-y-3">
              <h2 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white"><Mail size={18} className="text-[#007a55]" /> {t('patient.family.inviteTitle', 'Invite an adult with an account')}</h2>
              <p className="text-xs text-gray-500">{t('patient.family.inviteHint', 'They accept the invitation from their own account.')}</p>
              <form onSubmit={invite} className="flex flex-col sm:flex-row gap-2">
                <input className={inputClass} value={inviteId} onChange={(e) => setInviteId(e.target.value)} placeholder={t('patient.family.invitePlaceholder', 'Their phone number or email')} aria-label={t('patient.family.inviteLabel', 'Phone number or email')} required />
                <select className={`${inputClass} sm:w-44`} value={inviteRel} onChange={(e) => setInviteRel(e.target.value)} aria-label={t('patient.family.relationship', 'Relationship')}>
                  {MEMBER_RELATIONSHIPS.map((r) => <option key={r} value={r}>{RELATIONSHIP_LABEL[r]}</option>)}
                </select>
                <button type="submit" disabled={busy !== null || !inviteId.trim()} className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646] disabled:opacity-60 whitespace-nowrap">
                  {busy === 'invite' && <Loader2 size={16} className="animate-spin" />} {t('patient.family.sendInvite', 'Send invitation')}
                </button>
              </form>
              {(data.sentInvitations || []).length > 0 && (
                <ul className="space-y-2">
                  {data.sentInvitations.map((inv) => (
                    <li key={inv.invitationId} className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm">
                      <span className="text-gray-700 dark:text-gray-300">
                        {t('patient.family.waitingFor', 'Waiting for {{name}} ({{role}})', { name: inv.fullName, role: RELATIONSHIP_LABEL[inv.relationship] })}
                      </span>
                      <button
                        onClick={() => run(`cancel-${inv.invitationId}`, () => patientService.cancelInvitation(inv.invitationId))}
                        disabled={busy !== null}
                        className="text-xs font-semibold text-red-600 hover:underline"
                      >
                        {t('patient.common.cancel', 'Cancel')}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {me && !actingFor && (
            <div className="flex justify-center">
              <button
                onClick={() => remove({ patientId: me.patientId }, true)}
                disabled={busy !== null}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
              >
                <LogOut size={16} />
                {me.isCreator && members.length <= 1 ? t('patient.family.close', 'Close this family') : t('patient.family.leave', 'Leave this family')}

              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Family;
