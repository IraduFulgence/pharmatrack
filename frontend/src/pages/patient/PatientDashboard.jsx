import React, { useCallback, useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PatientSidebar from '../../components/patient/PatientSidebar';
import PatientHeader from '../../components/patient/PatientHeader';
import { patientService } from '../../services/patientService';
import { Repeat, UserCheck } from 'lucide-react';
import { OPEN_STATUSES, PATIENT_DASHBOARD, actingSession, chatSeen, currentUser } from '../../utils/patient';

const MESSAGES_POLL_MS = 60000;

// Layout for patients: medicines, cart and orders (the same features as the mobile app).
const PatientDashboard = () => {
  const { t } = useTranslation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [openOrders, setOpenOrders] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const actingFor = actingSession.current();
  // Accounts created with Google: date of birth, phone etc. are asked before the first order.
  const [profileComplete, setProfileComplete] = useState(currentUser().profileComplete !== false);

  const switchBack = () => {
    actingSession.stop();
    window.location.assign(`${PATIENT_DASHBOARD}/family`);
  };

  // Pages call these after changing the cart or orders, so the badges stay right.
  const refreshCart = useCallback(async () => {
    try {
      const res = await patientService.getCart();
      setCartCount((res.data?.items || []).reduce((sum, i) => sum + Number(i.quantity), 0));
    } catch {
      // Badge only; the Cart page shows real errors.
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    try {
      const res = await patientService.getOrders();
      setOpenOrders((res.data || []).filter((o) => OPEN_STATUSES.includes(o.status)).length);
    } catch {
      // Badge only.
    }
  }, []);

  // Conversations where the pharmacy replied since you last looked.
  const refreshMessages = useCallback(async () => {
    try {
      const res = await patientService.getChats();
      const seen = chatSeen.all();
      setUnreadMessages((res.data || []).filter((c) => chatSeen.isUnread(c, seen)).length);
    } catch {
      // Badge only.
    }
  }, []);

  // Check with the server (sessions from before this was saved at login don't know).
  useEffect(() => {
    patientService.getProfile()
      .then((res) => {
        const complete = res.data?.profileComplete !== false;
        setProfileComplete(complete);
        try {
          const user = JSON.parse(localStorage.getItem('user')) || {};
          localStorage.setItem('user', JSON.stringify({ ...user, profileComplete: complete }));
        } catch { /* ignore */ }
      })
      .catch(() => { /* keep what login said */ });
  }, []);

  const markProfileComplete = useCallback(() => setProfileComplete(true), []);

  useEffect(() => {
    refreshCart();
    refreshOrders();
    refreshMessages();
    const timer = setInterval(refreshMessages, MESSAGES_POLL_MS);
    return () => clearInterval(timer);
  }, [refreshCart, refreshOrders, refreshMessages]);

  return (
    <div className="min-h-screen bg-[#f8f9fa] dark:bg-gray-950 flex">
      <PatientSidebar
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        badges={{ cart: cartCount, orders: openOrders, messages: unreadMessages }}
      />
      <div className="flex-grow flex flex-col min-w-0">
        <PatientHeader setIsOpen={setIsSidebarOpen} cartCount={cartCount} />
        {actingFor && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-100 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 px-4 lg:px-8 py-2.5 text-sm" role="status">
            <span className="flex items-center gap-2">
              <Repeat size={16} /> {t('patient.acting.banner', 'You are acting for {{name}}. Orders and prescriptions here are theirs.', { name: actingFor.fullName })}
            </span>
            <button onClick={switchBack} className="px-3 py-1 rounded-lg bg-amber-900 text-white text-xs font-semibold hover:bg-amber-800">
              {t('patient.acting.switchBack', 'Switch back to my account')}

            </button>
          </div>
        )}
        {!profileComplete && !actingFor && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#e6f4ef] dark:bg-[#007a55]/15 text-[#0B5D43] dark:text-[#34d399] px-4 lg:px-8 py-2.5 text-sm" role="status">
            <span className="flex items-center gap-2">
              <UserCheck size={16} /> {t('patient.completeProfile.banner', 'Add your date of birth and phone number to start ordering medicines.')}
            </span>
            <Link to={`${PATIENT_DASHBOARD}/profile#complete-profile`} className="px-3 py-1 rounded-lg bg-[#007a55] text-white text-xs font-semibold hover:bg-[#006646]">
              {t('patient.completeProfile.title', 'Finish your profile')}
            </Link>
          </div>
        )}
        <main className="flex-grow p-4 lg:p-8 overflow-y-auto">
          <Outlet context={{ refreshCart, refreshOrders, refreshMessages, cartCount, profileComplete, markProfileComplete }} />

        </main>
      </div>
    </div>
  );
};

export default PatientDashboard;
