import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useTranslation } from 'react-i18next';
import { Loader2, Lock, X } from 'lucide-react';
import { authService } from '../../services/authentication';
import { afterLogin } from '../../utils/guestAge';

/** The Google client ID for this site (VITE_GOOGLE_CLIENT_ID). Without it the button is hidden. */
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

/** Saves the session the same way as a password login, then opens the patient's page. */
export const useStartPatientSession = () => {
  const navigate = useNavigate();
  return (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    localStorage.setItem('lastActivityAt', String(Date.now()));
    navigate(afterLogin.take() || data.redirectTo || '/patient/dashboard');
  };
};

/**
 * "Sign in with Google" for patients, with an "Or continue with" divider above it.
 * New Google users get an account straight away; if the email already has a PharmaTrack
 * account, its password is asked once to connect Google.
 */
const GoogleSignIn = ({ dividerText, onError }) => {
  const { t, i18n } = useTranslation();
  const startSession = useStartPatientSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState(null); // { linkToken, email }
  const [password, setPassword] = useState('');

  if (!GOOGLE_CLIENT_ID) return null;

  const fail = (message) => {
    setError(message);
    onError?.(message);
  };

  const onGoogle = async ({ credential }) => {
    if (!credential) {
      fail(t('auth.google.failed', 'Google sign-in failed. Please try again.'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await authService.googleSignIn(credential);
      if (res.data?.linkRequired) {
        setLink({ linkToken: res.data.linkToken, email: res.data.email });
        return;
      }
      startSession(res.data);
    } catch (err) {
      fail(err.message || t('auth.google.failed', 'Google sign-in failed. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const connect = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await authService.googleLink(link.linkToken, password);
      startSession(res.data);
    } catch (err) {
      setError(err.message || t('auth.google.linkFailed', 'Could not connect Google. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-6">
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-300 dark:border-gray-700" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white dark:bg-gray-950 text-gray-500">
            {dividerText || t('auth.orContinueWith', 'Or continue with')}
          </span>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-2 w-full">
        {busy && !link ? (
          <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 size={16} className="animate-spin" /> {t('auth.google.signingIn', 'Signing in with Google…')}</p>
        ) : (
          <GoogleLogin
            onSuccess={onGoogle}
            onError={() => fail(t('auth.google.failed', 'Google sign-in failed. Please try again.'))}
            theme="outline"
            size="large"
            text="continue_with"
            locale={(i18n.language || 'en').split('-')[0]}
          />
        )}
        <p className="text-xs text-gray-500 text-center">{t('auth.google.patientsOnly', 'Google sign-in is for patients.')}</p>
        {error && !link && <p className="text-sm text-red-600 text-center" role="alert">{error}</p>}
      </div>

      {link && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="google-link-title">
          <form onSubmit={connect} className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h2 id="google-link-title" className="text-lg font-bold text-gray-900 dark:text-white">
                {t('auth.google.linkTitle', 'Connect Google to your account')}
              </h2>
              <button type="button" onClick={() => { setLink(null); setPassword(''); setError(''); }} className="text-gray-400 hover:text-gray-600" aria-label={t('patient.common.close', 'Close')}>
                <X size={20} />
              </button>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {t('auth.google.linkBody', '{{email}} already has a PharmaTrack account. Enter its password once; after that you can sign in with Google.', { email: link.email })}
            </p>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.google.passwordPlaceholder', 'Your PharmaTrack password')}
                aria-label={t('auth.google.passwordPlaceholder', 'Your PharmaTrack password')}
                required
                autoFocus
                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55]"
              />
            </div>
            {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
            <button type="submit" disabled={busy || !password} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646] disabled:opacity-60">
              {busy && <Loader2 size={16} className="animate-spin" />} {t('auth.google.connect', 'Connect and sign in')}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default GoogleSignIn;
