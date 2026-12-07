import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Search, ShoppingCart, LogOut, ChevronDown, UserCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PATIENT_DASHBOARD, actingSession, currentUser } from '../../utils/patient';
import LanguageSwitcher from '../LanguageSwitcher';

const initials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
};

const PatientHeader = ({ setIsOpen, cartCount = 0 }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const user = currentUser();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const search = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(`${PATIENT_DASHBOARD}/marketplace${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  };

  const logout = () => {
    actingSession.clear();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <header className="h-20 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-4 px-4 lg:px-8">
      <button onClick={() => setIsOpen(true)} className="lg:hidden text-gray-500" aria-label={t('patient.menu.open', 'Open menu')}>
        <Menu size={24} />
      </button>

      {/* Search any medicine from anywhere in the dashboard */}
      <form onSubmit={search} className="hidden md:flex flex-grow max-w-xl relative" role="search">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search size={18} className="text-gray-400" />
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('patient.header.searchPlaceholder', 'Search a medicine or what it treats, e.g. headache')}
          aria-label={t('patient.header.searchLabel', 'Search medicines')}
          className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#007a55]"
        />
      </form>

      <div className="flex items-center gap-3 ml-auto">
        <LanguageSwitcher />
        <Link
          to={`${PATIENT_DASHBOARD}/cart`}
          className="relative p-2 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-full transition-colors"
          aria-label={t('patient.header.cartLabel', 'Cart, {{count}} items', { count: cartCount })}
        >
          <ShoppingCart size={22} />
          {cartCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1 bg-[#007a55] text-white text-[11px] font-bold rounded-full flex items-center justify-center border-2 border-white dark:border-gray-900">
              {cartCount}
            </span>
          )}
        </Link>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="flex items-center gap-2 p-1 pr-2 rounded-full hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <div className="w-10 h-10 rounded-full bg-[#e6f4ef] dark:bg-gray-800 text-[#007a55] dark:text-[#34d399] font-bold text-sm flex items-center justify-center border border-gray-200 dark:border-gray-700">
              {initials(user.fullName)}
            </div>
            <ChevronDown size={16} className={`text-gray-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-gray-100 dark:border-gray-800 overflow-hidden z-50" role="menu">
              <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
                <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{user.fullName || t('patient.role', 'Patient')}</p>
                <p className="text-xs text-gray-500 truncate mt-0.5">{user.email || user.phoneNumber || ''}</p>
              </div>
              <div className="p-2 space-y-1">
                <Link
                  to={`${PATIENT_DASHBOARD}/profile`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                  role="menuitem"
                >
                  <UserCircle size={16} /> {t('patient.header.myProfile', 'My profile')}
                </Link>
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                  role="menuitem"
                >
                  <LogOut size={16} /> {t('patient.header.signOut', 'Sign out')}

                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default PatientHeader;
