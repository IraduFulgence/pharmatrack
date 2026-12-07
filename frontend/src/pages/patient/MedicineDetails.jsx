import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Pill, MapPin, Phone, Minus, Plus, ShoppingCart, Loader2, FileText, Info, BadgeCheck } from 'lucide-react';
import { patientService } from '../../services/patientService';
import MedicineTags from '../../components/patient/MedicineTags';
import { PATIENT_DASHBOARD, formatRwf, imageUrl, medicineTitle } from '../../utils/patient';

const priceRange = (p) =>
  Number(p.lowest_price) === Number(p.highest_price)
    ? formatRwf(p.lowest_price)
    : `${formatRwf(p.lowest_price)} – ${formatRwf(p.highest_price)}`;

/** One pharmacy's offer: price, stock, a quantity picker and "Add to cart". */
const PharmacyOffer = ({ offer, busy, onAdd, initialQty = 1 }) => {
  const { t } = useTranslation();
  const max = Math.max(0, Number(offer.available_quantity || 0));
  const [qty, setQty] = useState(() => Math.max(1, Math.min(initialQty, max || 1)));
  const clamp = (n) => Math.min(Math.max(1, Number.isFinite(n) ? Math.round(n) : 1), Math.max(1, max));

  return (
    <li className="p-4 flex flex-col md:flex-row md:items-center gap-4">
      <div className="min-w-0 flex-grow">
        <p className="font-semibold text-gray-900 dark:text-white">{offer.pharmacy_name || t('patient.common.pharmacy', 'Pharmacy')}</p>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
          {offer.location_address && <span className="flex items-center gap-1"><MapPin size={13} />{offer.location_address}</span>}
          {offer.phone_number && (
            <a href={`tel:${offer.phone_number}`} className="flex items-center gap-1 hover:text-[#007a55]"><Phone size={13} />{offer.phone_number}</a>
          )}
        </div>
        <p className="mt-1 text-xs text-gray-500">{t('patient.medicine.inStock', '{{count}} in stock', { count: max })}</p>
      </div>
      <p className="text-base font-bold text-[#007a55] md:w-44 md:text-right">{priceRange(offer)}</p>
      <div className="flex items-center gap-3">
        <div className="flex items-center border border-gray-200 dark:border-gray-700 rounded-lg">
          <button
            onClick={() => setQty((q) => clamp(q - 1))}
            disabled={qty <= 1}
            className="p-2 text-gray-600 dark:text-gray-300 disabled:opacity-40"
            aria-label={t('patient.common.fewer', 'Fewer')}
          >
            <Minus size={16} />
          </button>
          <input
            type="number"
            min={1}
            max={max}
            value={qty}
            onChange={(e) => setQty(clamp(Number(e.target.value)))}
            className="w-14 text-center bg-transparent text-sm font-semibold text-gray-900 dark:text-white focus:outline-none [appearance:textfield]"
            aria-label={t('patient.common.quantity', 'Quantity')}
          />
          <button
            onClick={() => setQty((q) => clamp(q + 1))}
            disabled={qty >= max}
            className="p-2 text-gray-600 dark:text-gray-300 disabled:opacity-40"
            aria-label={t('patient.common.more', 'More')}
          >
            <Plus size={16} />
          </button>
        </div>
        <button
          onClick={() => onAdd(offer, qty)}
          disabled={busy || max < 1}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646] disabled:opacity-60"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <ShoppingCart size={16} />}
          {t('patient.medicine.addToCart', 'Add to cart')}
        </button>
      </div>
    </li>
  );
};

const MedicineDetails = () => {
  const { t } = useTranslation();
  const { medicineId } = useParams();
  const [searchParams] = useSearchParams();
  // From a prescription: how many are still left to order.
  const prescribedQty = Math.max(1, Math.floor(Number(searchParams.get('qty')) || 1));
  const navigate = useNavigate();
  const { refreshCart } = useOutletContext();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busyPharmacy, setBusyPharmacy] = useState(null);
  const [notice, setNotice] = useState(null); // { type: 'success' | 'error', text }

  useEffect(() => {
    setData(null);
    setError('');
    patientService.getMedicinePharmacies(medicineId)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message || t('patient.medicine.loadError', 'Could not load this medicine.')));
  }, [medicineId, t]);

  const addToCart = async (offer, quantity) => {
    setBusyPharmacy(offer.pharmacy_id);
    setNotice(null);
    try {
      try {
        await patientService.addToCart(offer.pharmacy_id, Number(medicineId), quantity);
      } catch (err) {
        // A cart holds medicines from one pharmacy only. Offer to start a new cart here.
        if (!/another pharmacy/i.test(err.message || '')) throw err;
        const replace = window.confirm(
          t('patient.medicine.replaceCart', 'Your cart has medicines from another pharmacy. Empty it and start a new cart at {{pharmacy}}?', {
            pharmacy: offer.pharmacy_name || t('patient.medicine.thisPharmacy', 'this pharmacy'),
          }),
        );
        if (!replace) return;
        const cart = await patientService.getCart();
        for (const item of cart.data?.items || []) await patientService.removeCartItem(item.item_id);
        await patientService.addToCart(offer.pharmacy_id, Number(medicineId), quantity);
      }
      await refreshCart();
      setNotice({ type: 'success', text: t('patient.medicine.added', 'Added {{count}} to your cart.', { count: quantity }) });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || t('patient.medicine.addError', 'Could not add to cart.') });
    } finally {
      setBusyPharmacy(null);
    }
  };

  if (error) {
    return (
      <div className="max-w-4xl mx-auto">
        <p className="text-red-600">{error}</p>
        <Link to={`${PATIENT_DASHBOARD}/marketplace`} className="mt-3 inline-block text-sm font-medium text-[#007a55]">{t('patient.medicine.backToMedicines', 'Back to medicines')}</Link>
      </div>
    );
  }
  if (!data) {
    return <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" size={32} /></div>;
  }

  const { medicine, pharmacies = [] } = data;
  const img = imageUrl(medicine.image_url);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">
        <ArrowLeft size={16} /> {t('patient.common.back', 'Back')}
      </button>

      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-56 aspect-square rounded-xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center overflow-hidden shrink-0">
          {img ? <img src={img} alt="" className="w-full h-full object-cover" /> : <Pill size={56} className="text-gray-300 dark:text-gray-600" />}
        </div>
        <div className="space-y-3 min-w-0">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{medicineTitle(medicine)}</h1>
            <p className="text-sm text-gray-500">
              {[medicine.generic_name, medicine.brand_name, medicine.dosage_form].filter(Boolean).join(' · ')}
            </p>
          </div>
          <MedicineTags medicine={medicine} maxIndications={6} />
          {medicine.admin_reviewed === false && medicine.added_by_pharmacy && (
            <p className="flex items-center gap-1.5 text-xs text-emerald-800 dark:text-emerald-300">
              <BadgeCheck size={14} /> {t('patient.medicine.addedBy', 'Added by {{pharmacy}}, a verified PharmaTrack pharmacy.', { pharmacy: medicine.added_by_pharmacy })}
            </p>
          )}
          {medicine.requires_prescription && (
            <p className="flex items-start gap-2 text-sm text-red-700 bg-red-50 dark:bg-red-500/10 dark:text-red-300 rounded-lg p-3">
              <FileText size={16} className="mt-0.5 shrink-0" />
              {t('patient.medicine.rxNotice', 'Prescription required. At checkout, add your prescription number or a photo of it; the pharmacy checks it before preparing your order.')}
            </p>
          )}
          {medicine.description && <p className="text-sm text-gray-700 dark:text-gray-300">{medicine.description}</p>}
          {medicine.dosage_notes && (
            <p className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
              <Info size={16} className="mt-0.5 shrink-0 text-[#007a55]" />
              <span><span className="font-semibold">{t('patient.medicine.usualDosage', 'Usual dosage:')} </span>{medicine.dosage_notes} {t('patient.medicine.followAdvice', "Follow your doctor's or pharmacist's advice.")}</span>
            </p>
          )}
        </div>
      </section>

      {notice && (
        <div className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm ${notice.type === 'success' ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'}`} role="status">
          <span>{notice.text}</span>
          {notice.type === 'success' && (
            <Link to={`${PATIENT_DASHBOARD}/cart`} className="font-semibold underline">{t('patient.medicine.goToCart', 'Go to cart')}</Link>
          )}
        </div>
      )}

      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <h2 className="font-semibold text-gray-900 dark:text-white">{t('patient.medicine.pharmaciesWith', 'Pharmacies with this medicine')}</h2>
          <p className="text-xs text-gray-500 mt-0.5">{t('patient.medicine.cheapestFirst', 'Cheapest first. Your cart can hold medicines from one pharmacy at a time.')}</p>
        </div>
        {pharmacies.length === 0 ? (
          <p className="px-5 py-6 text-sm text-gray-500">{t('patient.medicine.noneInStock', 'No pharmacy has this medicine in stock right now.')}</p>

        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {pharmacies.map((p) => (
              <PharmacyOffer
                key={p.pharmacy_id}
                offer={p}
                busy={busyPharmacy === p.pharmacy_id}
                onAdd={addToCart}
                initialQty={prescribedQty}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default MedicineDetails;
