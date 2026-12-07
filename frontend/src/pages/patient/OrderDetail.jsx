import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Loader2, MapPin, Phone, FileText, CheckCircle2, Circle, XCircle } from 'lucide-react';
import { patientService } from '../../services/patientService';
import OrderStatusBadge from '../../components/patient/OrderStatusBadge';
import { PATIENT_DASHBOARD, formatRwf, formatDateTime, medicineTitle, PAYMENT_LABEL } from '../../utils/patient';

// The normal path of an order. Rejected or cancelled orders stop where they are.
const STEPS = [
  { status: 'PENDING', label: 'Sent to pharmacy', i18n: 'patient.orderDetail.stepSent' },
  { status: 'ACCEPTED', label: 'Being prepared', i18n: 'patient.orderStatus.ACCEPTED' },
  { status: 'READY_FOR_COLLECTION', label: 'Ready for pickup', i18n: 'patient.orderStatus.READY_FOR_COLLECTION' },
  { status: 'COMPLETED', label: 'Collected', i18n: 'patient.orderStatus.COMPLETED' },
];

const Progress = ({ status }) => {
  const { t } = useTranslation();
  if (status === 'REJECTED' || status === 'CANCELLED') return null;
  const reached = STEPS.findIndex((s) => s.status === status);
  return (
    <ol className="grid grid-cols-4 gap-2">
      {STEPS.map((s, i) => {
        const done = i <= reached;
        return (
          <li key={s.status} className="flex flex-col items-center text-center gap-1.5">
            {done
              ? <CheckCircle2 size={22} className="text-[#007a55]" />
              : <Circle size={22} className="text-gray-300 dark:text-gray-600" />}
            <span className={`text-xs ${done ? 'font-semibold text-gray-900 dark:text-white' : 'text-gray-500'}`}>{t(s.i18n, s.label)}</span>
          </li>
        );
      })}
    </ol>
  );
};

const OrderDetail = () => {
  const { t } = useTranslation();
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const justPlaced = searchParams.get('placed') === '1';
  const { refreshOrders } = useOutletContext();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await patientService.getOrder(orderId);
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.message || t('patient.orderDetail.loadError', 'Could not load this order.'));
    }
  }, [orderId]);

  useEffect(() => { load(); }, [load]);

  const cancel = async () => {
    if (!window.confirm(t('patient.orderDetail.cancelConfirm', 'Cancel this order? The pharmacy will stop preparing it.'))) return;
    setCancelling(true);
    try {
      await patientService.cancelOrder(orderId);
      await load();
      refreshOrders();
    } catch (err) {
      setError(err.message || t('patient.orderDetail.cancelError', 'Could not cancel the order.'));
    } finally {
      setCancelling(false);
    }
  };

  if (!data && !error) {
    return <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" size={32} /></div>;
  }

  const order = data?.order;
  const items = data?.items || [];
  // Only orders the pharmacy hasn't accepted yet, and not already paid, can be cancelled.
  const canCancel = order && order.status === 'PENDING' && order.payment_status !== 'PAID';

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <Link to={`${PATIENT_DASHBOARD}/orders`} className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">
        <ArrowLeft size={16} /> {t('patient.menu.orders', 'My orders')}
      </Link>

      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      {order && (
        <>
          {justPlaced && order.status === 'PENDING' && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 px-4 py-3 text-sm" role="status">
              {t('patient.orderDetail.placed', "Order placed. The pharmacy will confirm it, and this page shows when it's ready for pickup.")}
            </div>
          )}

          <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">{t('patient.orders.orderNumber', 'Order #{{id}}', { id: order.order_id })}</h1>
                <p className="text-sm text-gray-500">{t('patient.orderDetail.placedAt', 'Placed {{date}}', { date: formatDateTime(order.created_at) })}</p>
                {order.ordered_for_name && <p className="text-sm text-gray-500">{t('patient.orders.forName', 'For {{name}}', { name: order.ordered_for_name })}</p>}
              </div>
              <OrderStatusBadge status={order.status} />
            </div>

            <Progress status={order.status} />

            {order.status === 'REJECTED' && (
              <p className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 p-3 text-sm">
                <XCircle size={16} className="mt-0.5 shrink-0" />
                {order.rejection_reason
                  ? t('patient.orderDetail.rejectedReason', 'The pharmacy could not accept this order: {{reason}}', { reason: order.rejection_reason })
                  : t('patient.orderDetail.rejected', 'The pharmacy could not accept this order.')}
              </p>
            )}
            {order.status === 'READY_FOR_COLLECTION' && (
              <p className="rounded-lg bg-violet-50 dark:bg-violet-500/10 text-violet-800 dark:text-violet-300 p-3 text-sm">
                {order.payment_method === 'CASH_ON_COLLECTION'
                  ? t('patient.orderDetail.readyPayThere', 'Your order is ready. Collect it at the pharmacy and pay there.')
                  : t('patient.orderDetail.ready', 'Your order is ready. Collect it at the pharmacy.')}
              </p>
            )}

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800 p-4">
                <p className="text-xs text-gray-500">{t('patient.common.pharmacy', 'Pharmacy')}</p>
                <p className="font-semibold text-gray-900 dark:text-white">{order.pharmacy_name || t('patient.common.pharmacy', 'Pharmacy')}</p>
                {order.pharmacy_address && <p className="mt-1 flex items-center gap-1 text-gray-600 dark:text-gray-300"><MapPin size={14} />{order.pharmacy_address}</p>}
                {order.pharmacy_phone && (
                  <a href={`tel:${order.pharmacy_phone}`} className="mt-1 flex items-center gap-1 text-[#007a55] font-medium"><Phone size={14} />{order.pharmacy_phone}</a>
                )}
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800 p-4">
                <p className="text-xs text-gray-500">{t('patient.orderDetail.payment', 'Payment')}</p>
                <p className="font-semibold text-gray-900 dark:text-white">{PAYMENT_LABEL[order.payment_method] || order.payment_method}</p>
                <p className="mt-1 text-gray-600 dark:text-gray-300">
                  {order.payment_status === 'PAID' ? t('patient.orderDetail.paid', 'Paid') : t('patient.orderDetail.notPaid', 'Not paid yet')}
                  {order.mobile_money_provider ? ` · ${order.mobile_money_provider === 'MTN_MOMO' ? 'MTN MoMo' : 'Airtel Money'}` : ''}
                </p>
                {(order.prescription_reference || order.has_prescription_image) && (
                  <p className="mt-1 flex items-center gap-1 text-gray-600 dark:text-gray-300">
                    <FileText size={14} />
                    {t('patient.orderDetail.prescription', 'Prescription')} {order.prescription_reference || ''}{order.has_prescription_image ? ` ${t('patient.orderDetail.photoSent', '(photo sent)')}` : ''}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl">
            <h2 className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 font-semibold text-gray-900 dark:text-white">{t('patient.orderDetail.medicines', 'Medicines')}</h2>
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {items.map((i) => (
                <li key={i.order_item_id} className="px-5 py-3 flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white">{medicineTitle(i)}</p>
                    <p className="text-xs text-gray-500">{i.quantity} × {formatRwf(i.unit_price)}</p>
                  </div>
                  <p className="font-semibold text-gray-900 dark:text-white">{formatRwf(i.subtotal)}</p>
                </li>
              ))}
            </ul>
            <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <span className="text-sm text-gray-500">{t('patient.common.total', 'Total')}</span>
              <span className="text-lg font-bold text-gray-900 dark:text-white">{formatRwf(order.total)}</span>
            </div>
          </section>

          {canCancel && (
            <div className="flex justify-end">
              <button
                onClick={cancel}
                disabled={cancelling}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-300 text-sm font-semibold disabled:opacity-60"
              >
                {cancelling && <Loader2 size={16} className="animate-spin" />}
                {t('patient.orderDetail.cancel', 'Cancel order')}

              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default OrderDetail;
