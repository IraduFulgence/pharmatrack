import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ShoppingCart, Trash2, Minus, Plus, Loader2, MapPin, Phone, FileText, Upload, X, Users, Wallet, Smartphone,
} from 'lucide-react';
import { patientService } from '../../services/patientService';
import { PATIENT_DASHBOARD, RELATIONSHIP_LABEL, formatRwf, imageUrl, medicineTitle, rxDraft } from '../../utils/patient';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];


const Section = ({ title, icon, children }) => (
  <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
    <h2 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">{icon}{title}</h2>
    {children}
  </section>
);

const Choice = ({ selected, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={selected}
    className={`px-4 py-2.5 rounded-xl border text-sm font-medium text-left transition-colors ${
      selected
        ? 'border-[#007a55] bg-[#e6f4ef] text-[#007a55] dark:bg-[#007a55]/15 dark:text-[#34d399]'
        : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-300'
    }`}
  >
    {children}
  </button>
);

const Cart = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { refreshCart, refreshOrders, profileComplete = true } = useOutletContext();
  const [cart, setCart] = useState(null);
  const [error, setError] = useState('');
  const [busyItem, setBusyItem] = useState(null);

  // Checkout
  const [family, setFamily] = useState(null); // { meId, members } when the patient manages a family
  const [forPatientId, setForPatientId] = useState(null);
  const [rxReference, setRxReference] = useState(() => rxDraft.get()?.reference || '');
  const [rxPhoto, setRxPhoto] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH_ON_COLLECTION');
  const [provider, setProvider] = useState('MTN_MOMO');
  const [momoPhone, setMomoPhone] = useState('');
  const [placing, setPlacing] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await patientService.getCart();
      setCart(res.data);
      setError('');
    } catch (err) {
      setError(err.message || t('patient.cart.loadError', 'Could not load your cart.'));
    }
  }, [t]);

  useEffect(() => { load(); }, [load]);

  // Family heads and spouses can order for a family member.
  useEffect(() => {
    patientService.getFamily()
      .then((res) => {
        const { me, members = [] } = res.data || {};
        if (me?.canManage && members.length > 1) {
          const sorted = [...members].sort((a, b) =>
            a.patientId === me.patientId ? -1 : b.patientId === me.patientId ? 1 : a.fullName.localeCompare(b.fullName));
          setFamily({ meId: me.patientId, members: sorted });
          // A family member's prescription was looked up: order for them.
          const draftFor = rxDraft.get()?.forPatientId;
          setForPatientId(draftFor && members.some((m) => m.patientId === draftFor) ? draftFor : me.patientId);
        }
      })
      .catch(() => { /* no family: the order is for you */ });
  }, []);

  const changeQuantity = async (item, quantity) => {
    setBusyItem(item.item_id);
    try {
      if (quantity < 1) {
        if (!window.confirm(t('patient.cart.removeConfirm', 'Remove {{name}} from your cart?', { name: item.medicine_name }))) return;
        await patientService.removeCartItem(item.item_id);
      } else {
        await patientService.updateCartItem(item.item_id, quantity);
      }
      await load();
      refreshCart();
    } catch (err) {
      setError(err.message || t('patient.cart.updateError', 'Could not update your cart.'));
    } finally {
      setBusyItem(null);
    }
  };

  const pickPhoto = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow choosing the same file again
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      setCheckoutError(t('patient.cart.photoType', 'Choose a JPEG, PNG or WebP photo of the prescription.'));
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setCheckoutError(t('patient.cart.photoSize', 'Choose a photo under 5 MB.'));
      return;
    }
    setCheckoutError('');
    setRxPhoto(file);
  };

  const items = cart?.items || [];
  const needsRx = items.some((i) => i.requires_prescription);
  const orderingForOther = Boolean(family && forPatientId && forPatientId !== family.meId);

  const placeOrder = async (e) => {
    e.preventDefault();
    setCheckoutError('');
    if (needsRx && !rxReference.trim() && !rxPhoto) {
      setCheckoutError(t('patient.cart.rxMissing', 'Add your prescription number (or SMS code), or a photo of the prescription, so the pharmacy can check it.'));
      return;
    }
    if (paymentMethod === 'MOBILE_MONEY' && momoPhone.replace(/\D/g, '').length < 9) {
      setCheckoutError(t('patient.cart.momoMissing', 'Enter the Mobile Money number to pay from.'));
      return;
    }
    setPlacing(true);
    try {
      const res = await patientService.placeOrder({
        paymentMethod,
        ...(paymentMethod === 'MOBILE_MONEY' ? { mobileMoneyProvider: provider, paymentPhoneNumber: momoPhone.trim() } : {}),
        ...(needsRx ? { prescriptionReference: rxReference.trim() || undefined, prescriptionImage: rxPhoto } : {}),
        ...(orderingForOther ? { forPatientId } : {}),
      });
      rxDraft.clear();
      refreshCart();
      refreshOrders();
      const orderId = res.data?.order?.order_id;
      navigate(orderId ? `${PATIENT_DASHBOARD}/orders/${orderId}?placed=1` : `${PATIENT_DASHBOARD}/orders`);
    } catch (err) {
      setCheckoutError(err.message || t('patient.cart.placeError', 'Could not place the order.'));
      load();
    } finally {
      setPlacing(false);
    }
  };

  if (!cart && !error) {
    return <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" size={32} /></div>;
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center">
        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
        <ShoppingCart size={48} className="mx-auto text-gray-300" />
        <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">{t('patient.cart.empty', 'Your cart is empty')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('patient.cart.emptyHint', 'Find a medicine and add it from a pharmacy that has it in stock.')}</p>
        <Link to={`${PATIENT_DASHBOARD}/marketplace`} className="mt-5 inline-block px-5 py-2.5 rounded-xl bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646]">
          {t('patient.menu.findMedicines', 'Find medicines')}
        </Link>
      </div>
    );
  }

  const pharmacy = cart.cart || {};

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-5">{t('patient.cart.title', 'Cart and checkout')}</h1>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* Items */}
        <div className="lg:col-span-3 space-y-4">
          <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <p className="text-xs text-gray-500">{t('patient.cart.collectAt', 'Collect at')}</p>
              <p className="font-semibold text-gray-900 dark:text-white">{pharmacy.pharmacy_name || t('patient.common.pharmacy', 'Pharmacy')}</p>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                {pharmacy.pharmacy_address && <span className="flex items-center gap-1"><MapPin size={13} />{pharmacy.pharmacy_address}</span>}
                {pharmacy.pharmacy_phone && <span className="flex items-center gap-1"><Phone size={13} />{pharmacy.pharmacy_phone}</span>}
              </div>
            </div>
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {items.map((item) => {
                const img = imageUrl(item.image_url);
                const busy = busyItem === item.item_id;
                return (
                  <li key={item.item_id} className="p-4 flex items-center gap-4">
                    <div className="w-14 h-14 rounded-lg bg-gray-50 dark:bg-gray-800 overflow-hidden shrink-0 flex items-center justify-center">
                      {img ? <img src={img} alt="" className="w-full h-full object-cover" /> : <ShoppingCart size={20} className="text-gray-300" />}
                    </div>
                    <div className="min-w-0 flex-grow">
                      <Link to={`${PATIENT_DASHBOARD}/medicines/${item.medicine_id}`} className="text-sm font-semibold text-gray-900 dark:text-white hover:text-[#007a55]">
                        {medicineTitle(item)}
                      </Link>
                      <p className="text-xs text-gray-500">
                        {t('patient.cart.each', '{{price}} each', { price: formatRwf(item.unit_price) })}{item.requires_prescription ? ` · ${t('patient.medicine.rxRequired', 'Prescription required')}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center border border-gray-200 dark:border-gray-700 rounded-lg">
                      <button onClick={() => changeQuantity(item, Number(item.quantity) - 1)} disabled={busy} className="p-2 text-gray-600 dark:text-gray-300 disabled:opacity-40" aria-label={t('patient.common.fewer', 'Fewer')}>
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold text-gray-900 dark:text-white">
                        {busy ? <Loader2 size={14} className="animate-spin inline" /> : item.quantity}
                      </span>
                      <button onClick={() => changeQuantity(item, Number(item.quantity) + 1)} disabled={busy} className="p-2 text-gray-600 dark:text-gray-300 disabled:opacity-40" aria-label={t('patient.common.more', 'More')}>
                        <Plus size={14} />
                      </button>
                    </div>
                    <p className="w-28 text-right text-sm font-bold text-gray-900 dark:text-white">{formatRwf(item.subtotal)}</p>
                    <button onClick={() => changeQuantity(item, 0)} disabled={busy} className="p-2 text-gray-400 hover:text-red-600" aria-label={t('patient.cart.remove', 'Remove {{name}}', { name: item.medicine_name })}>
                      <Trash2 size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* Checkout */}
        <form onSubmit={placeOrder} className="lg:col-span-2 space-y-4">
          {family && (
            <Section title={t('patient.cart.whoFor', 'Who is this order for?')} icon={<Users size={18} className="text-[#007a55]" />}>
              <div className="flex flex-wrap gap-2">
                {family.members.map((m) => (
                  <Choice key={m.patientId} selected={m.patientId === forPatientId} onClick={() => setForPatientId(m.patientId)}>
                    {m.patientId === family.meId ? t('patient.cart.me', 'Me') : m.fullName.split(' ')[0]}
                    <span className="block text-[11px] font-normal text-gray-500">{RELATIONSHIP_LABEL[m.relationship] || ''}</span>
                  </Choice>
                ))}
              </div>
            </Section>
          )}

          {needsRx && (
            <Section title={t('patient.orderDetail.prescription', 'Prescription')} icon={<FileText size={18} className="text-red-600" />}>
              <p className="text-xs text-gray-500">
                {orderingForOther
                  ? t('patient.cart.rxHintOther', 'Some medicines need a prescription written for the person you are ordering for. Give its number (or SMS code), a photo, or both.')
                  : t('patient.cart.rxHint', 'Some medicines need a prescription. Give its number (or SMS code), a photo, or both.')}
              </p>
              <input
                type="text"
                value={rxReference}
                onChange={(e) => setRxReference(e.target.value)}
                placeholder={t('patient.cart.rxPlaceholder', 'Prescription number or SMS code')}
                aria-label={t('patient.cart.rxLabel', 'Prescription number')}
                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55]"
              />
              {rxPhoto ? (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm">
                  <span className="truncate text-gray-700 dark:text-gray-300">{rxPhoto.name}</span>
                  <button type="button" onClick={() => setRxPhoto(null)} className="text-gray-400 hover:text-red-600" aria-label={t('patient.cart.removePhoto', 'Remove photo')}><X size={16} /></button>
                </div>
              ) : (
                <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 px-3 py-3 text-sm font-medium text-gray-600 dark:text-gray-300 cursor-pointer hover:border-[#007a55] hover:text-[#007a55]">
                  <Upload size={16} /> {t('patient.cart.uploadPhoto', 'Upload a photo of the prescription')}
                  <input type="file" accept={PHOTO_TYPES.join(',')} onChange={pickPhoto} className="sr-only" />
                </label>
              )}
            </Section>
          )}

          <Section title={t('patient.orderDetail.payment', 'Payment')} icon={<Wallet size={18} className="text-[#007a55]" />}>
            <div className="grid grid-cols-2 gap-2">
              <Choice selected={paymentMethod === 'CASH_ON_COLLECTION'} onClick={() => setPaymentMethod('CASH_ON_COLLECTION')}>
                {t('patient.payment.CASH_ON_COLLECTION', 'Pay at the pharmacy')}
              </Choice>
              <Choice selected={paymentMethod === 'MOBILE_MONEY'} onClick={() => setPaymentMethod('MOBILE_MONEY')}>
                {t('patient.payment.MOBILE_MONEY', 'Mobile Money')}
              </Choice>
            </div>
            {paymentMethod === 'MOBILE_MONEY' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Choice selected={provider === 'MTN_MOMO'} onClick={() => setProvider('MTN_MOMO')}>MTN MoMo</Choice>
                  <Choice selected={provider === 'AIRTEL_MONEY'} onClick={() => setProvider('AIRTEL_MONEY')}>Airtel Money</Choice>
                </div>
                <div className="relative">
                  <Smartphone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="tel"
                    value={momoPhone}
                    onChange={(e) => setMomoPhone(e.target.value)}
                    placeholder={t('patient.cart.momoPlaceholder', 'Number to pay from, e.g. 078…')}
                    aria-label={t('patient.cart.momoLabel', 'Mobile Money number')}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55]"
                  />
                </div>
              </div>
            )}
          </Section>

          <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">{t('patient.common.total', 'Total')}</span>
              <span className="text-xl font-bold text-gray-900 dark:text-white">{formatRwf(cart.total)}</span>
            </div>
            {checkoutError && <p className="text-sm text-red-600" role="alert">{checkoutError}</p>}
            {!profileComplete && (
              <p className="text-sm rounded-lg bg-[#e6f4ef] dark:bg-[#007a55]/15 text-[#0B5D43] dark:text-[#34d399] p-3">
                {t('patient.completeProfile.beforeOrder', 'Add your date of birth and phone number before ordering.')}{' '}
                <Link to={`${PATIENT_DASHBOARD}/profile#complete-profile`} className="font-semibold underline">{t('patient.completeProfile.title', 'Finish your profile')}</Link>
              </p>
            )}
            <button
              type="submit"
              disabled={placing || !profileComplete}

              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#007a55] text-white font-semibold hover:bg-[#006646] disabled:opacity-60"
            >
              {placing && <Loader2 size={18} className="animate-spin" />}
              {t('patient.cart.placeOrder', 'Place order')}
            </button>
            <p className="text-xs text-gray-500 text-center">{t('patient.cart.confirmNote', "The pharmacy confirms your order and tells you when it's ready to collect.")}</p>

          </section>
        </form>
      </div>
    </div>
  );
};

export default Cart;
