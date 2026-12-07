import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronRight, Loader2 } from 'lucide-react';
import { patientService } from '../../services/patientService';
import OrderStatusBadge from '../../components/patient/OrderStatusBadge';
import { PATIENT_DASHBOARD, OPEN_STATUSES, formatRwf, formatDateTime, PAYMENT_LABEL } from '../../utils/patient';

const TABS = [
  { key: 'open', label: 'In progress', match: (o) => OPEN_STATUSES.includes(o.status) },
  { key: 'done', label: 'Past orders', match: (o) => !OPEN_STATUSES.includes(o.status) },
  { key: 'all', label: 'All', match: () => true },
];

const Orders = () => {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('open');

  useEffect(() => {
    patientService.getOrders()
      .then((res) => {
        const list = res.data || [];
        setOrders(list);
        // Nothing in progress: start on past orders instead of an empty list.
        if (!list.some((o) => OPEN_STATUSES.includes(o.status)) && list.length) setTab('done');
      })
      .catch((err) => setError(err.message || 'Could not load your orders.'));
  }, []);

  const shown = (orders || []).filter(TABS.find((t) => t.key === tab).match);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My orders</h1>

      <div className="flex gap-2" role="tablist">
        {TABS.map((t) => {
          const count = (orders || []).filter(t.match).length;
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                tab === t.key
                  ? 'bg-[#007a55] text-white'
                  : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:border-gray-300'
              }`}
            >
              {t.label}{orders ? ` (${count})` : ''}
            </button>
          );
        })}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!error && orders === null && (
        <div className="py-16 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" size={32} /></div>
      )}

      {orders && shown.length === 0 && (
        <div className="py-16 text-center">
          <Package size={44} className="mx-auto text-gray-300" />
          <p className="mt-3 text-gray-500">
            {tab === 'open' ? 'No orders in progress.' : 'No orders here yet.'}{' '}
            <Link to={`${PATIENT_DASHBOARD}/marketplace`} className="text-[#007a55] font-medium">Find medicines</Link>
          </p>
        </div>
      )}

      {shown.length > 0 && (
        <ul className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl divide-y divide-gray-100 dark:divide-gray-800">
          {shown.map((o) => (
            <li key={o.order_id}>
              <Link to={`${PATIENT_DASHBOARD}/orders/${o.order_id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                <div className="min-w-0 flex-grow">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                    Order #{o.order_id} · {o.pharmacy_name || 'Pharmacy'}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {formatDateTime(o.created_at)} · {o.item_count} {Number(o.item_count) === 1 ? 'item' : 'items'} · {PAYMENT_LABEL[o.payment_method] || o.payment_method}
                    {o.ordered_for_name ? ` · For ${o.ordered_for_name}` : ''}
                  </p>
                </div>
                <p className="hidden sm:block text-sm font-bold text-gray-900 dark:text-white">{formatRwf(o.total)}</p>
                <OrderStatusBadge status={o.status} />
                <ChevronRight size={16} className="text-gray-400 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Orders;
