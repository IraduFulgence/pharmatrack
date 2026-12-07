import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, MapPin, ShoppingCart, MessageCircle, Navigation } from 'lucide-react';
import { afterLogin } from '../../utils/guestAge';

/** What an account unlocks, with buttons that bring the guest back to `returnTo` after logging in. */
const AccountPrompt = ({ returnTo, title = 'See where to get it' }) => {
  const remember = () => afterLogin.set(returnTo);
  return (
    <div className="rounded-2xl border border-[#007a55]/30 bg-[#e6f4ef]/60 dark:bg-[#007a55]/10 p-5 space-y-3">
      <h3 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
        <Lock size={18} className="text-[#007a55]" /> {title}
      </h3>
      <p className="text-sm text-gray-700 dark:text-gray-300">Create a free account to:</p>
      <ul className="grid sm:grid-cols-2 gap-2 text-sm text-gray-700 dark:text-gray-300">
        <li className="flex items-center gap-2"><MapPin size={16} className="text-[#007a55]" /> See which pharmacies have it, and where</li>
        <li className="flex items-center gap-2"><Navigation size={16} className="text-[#007a55]" /> Get directions to the nearest one</li>
        <li className="flex items-center gap-2"><ShoppingCart size={16} className="text-[#007a55]" /> Order and collect when it's ready</li>
        <li className="flex items-center gap-2"><MessageCircle size={16} className="text-[#007a55]" /> Message pharmacies</li>
      </ul>
      <div className="flex flex-wrap gap-2 pt-1">
        <Link to="/register" onClick={remember} className="px-4 py-2.5 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646]">
          Create free account
        </Link>
        <Link to="/login" onClick={remember} className="px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-800">
          Log in
        </Link>
      </div>
    </div>
  );
};

export default AccountPrompt;
