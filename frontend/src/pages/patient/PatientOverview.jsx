import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, ShoppingCart, Package, ChevronRight, Pill } from 'lucide-react';
import { patientService } from '../../services/patientService';
import OrderStatusBadge from '../../components/patient/OrderStatusBadge';
import { PATIENT_DASHBOARD, OPEN_STATUSES, currentUser, formatRwf, formatDateTime } from '../../utils/patient';

// The search term stays English (what the catalogue holds); only the chip label is translated.
const SUGGESTIONS = [
  { term: 'Paracetamol', key: 'paracetamol' },
  { term: 'Headache', key: 'headache' },
  { term: 'Fever', key: 'fever' },
  { term: 'Cough', key: 'cough' },
  { term: 'Vitamins', key: 'vitamins' },
];

const PatientOverview = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { cartCount } = useOutletContext();
  const user = currentUser();
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    patientService.getOrders()
      .then((res) => setOrders(res.data || []))
      .catch((err) => setError(err.message || t('patient.orders.loadError', 'Could not load your orders.')));
  }, []);

  const search = (q) => {
    const term = q.trim();
    navigate(`${PATIENT_DASHBOARD}/marketplace${term ? `?q=${encodeURIComponent(term)}` : ''}`);
  };

  const openOrders = (orders || []).filter((o) => OPEN_STATUSES.includes(o.status));
  const readyCount = openOrders.filter((o) => o.status === 'READY_FOR_COLLECTION').length;
  const recent = (orders || []).slice(0, 5);
  const firstName = (user.fullName || '').split(' ')[0];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {firstName ? t('patient.overview.hello', 'Hello, {{name}}', { name: firstName }) : t('patient.overview.welcome', 'Welcome')}
        </h1>
        <p className="text-sm text-gray-500 mt-1">{t('patient.overview.intro', "Find medicines at pharmacies near you and collect them when they're ready.")}</p>
      </div>

      {/* Search */}
      <div className="bg-[#007a55] rounded-2xl p-6 text-white">
        <h2 className="text-lg font-semibold">{t('patient.overview.needToday', 'What do you need today?')}</h2>
        <form
          onSubmit={(e) => { e.preventDefault(); search(query); }}
          className="mt-4 flex flex-col sm:flex-row gap-3"
          role="search"
        >
          <div className="relative flex-grow">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('patient.search.placeholder', 'Medicine name, or what it treats')}
              aria-label={t('patient.header.searchLabel', 'Search medicines')}
              className="w-full rounded-xl pl-10 pr-4 py-3 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-white/60"
            />
          </div>
          <button type="submit" className="px-6 py-3 rounded-xl bg-white text-[#007a55] font-semibold hover:bg-gray-100">
            {t('patient.search.button', 'Search')}
          </button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s.key}
              onClick={() => search(s.term)}
              className="text-xs font-medium px-3 py-1 rounded-full bg-white/15 hover:bg-white/25"
            >
              {t(`patient.overview.suggestion.${s.key}`, s.term)}
            </button>
          ))}
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to={`${PATIENT_DASHBOARD}/cart`} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 hover:border-[#007a55] transition-colors">
          <ShoppingCart className="text-[#007a55]" size={22} />
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{cartCount}</p>
          <p className="text-sm text-gray-500">{cartCount === 1 ? t('patient.overview.itemInCart', 'item in your cart') : t('patient.overview.itemsInCart', 'items in your cart')}</p>
        </Link>
        <Link to={`${PATIENT_DASHBOARD}/orders`} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 hover:border-[#007a55] transition-colors">
          <Package className="text-blue-600" size={22} />
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{orders ? openOrders.length : '–'}</p>
          <p className="text-sm text-gray-500">{t('patient.overview.ordersInProgress', 'orders in progress')}</p>
        </Link>
        <Link to={`${PATIENT_DASHBOARD}/orders`} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 hover:border-[#007a55] transition-colors">
          <Pill className="text-violet-600" size={22} />
          <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{orders ? readyCount : '–'}</p>
          <p className="text-sm text-gray-500">{t('patient.overview.readyToCollect', 'ready to collect')}</p>
        </Link>
      </div>

      {/* Recent orders */}
      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <h2 className="font-semibold text-gray-900 dark:text-white">{t('patient.overview.recentOrders', 'Recent orders')}</h2>
          <Link to={`${PATIENT_DASHBOARD}/orders`} className="text-sm font-medium text-[#007a55]">{t('patient.common.seeAll', 'See all')}</Link>
        </div>
        {error && <p className="px-5 py-4 text-sm text-red-600">{error}</p>}
        {!error && orders === null && <p className="px-5 py-4 text-sm text-gray-500">{t('patient.common.loading', 'Loading…')}</p>}
        {!error && orders && recent.length === 0 && (
          <p className="px-5 py-6 text-sm text-gray-500">
            {t('patient.overview.noOrders', 'No orders yet.')}{' '}
            <Link to={`${PATIENT_DASHBOARD}/marketplace`} className="text-[#007a55] font-medium">{t('patient.overview.findToStart', 'Find a medicine to get started')}</Link>
          </p>
        )}
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {recent.map((o) => (
            <li key={o.order_id}>
              <Link
                to={`${PATIENT_DASHBOARD}/orders/${o.order_id}`}
                className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 dark:hover:bg-gray-800/50"
              >
                <div className="min-w-0 flex-grow">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                    #{o.order_id} · {o.pharmacy_name || t('patient.common.pharmacy', 'Pharmacy')}
                  </p>
                  <p className="text-xs text-gray-500">
                    {o.item_count} {Number(o.item_count) === 1 ? t('patient.common.item', 'item') : t('patient.common.items', 'items')} · {formatRwf
(o.total)} · {formatDateTime(o.created_at)}
                  </p>
                </div>
                <OrderStatusBadge status={o.status} />
                <ChevronRight size={16} className="text-gray-400 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

export default PatientOverview;
