import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, X, Pill, Loader2, Store } from 'lucide-react';
import { publicCatalogueService } from '../../services/publicCatalogueService';
import MedicineTags from '../../components/patient/MedicineTags';
import { PrescriptionMatchChips, ScanPrescriptionButton, usePrescriptionScan } from '../../components/prescription/PrescriptionScan';
import GuestAgeGate from '../../components/guest/GuestAgeGate';
import { ageSuitability } from '../../utils/guestAge';
import { PATIENT_DASHBOARD, formatRwf, imageUrl, medicineTitle } from '../../utils/patient';
import { isPatientSignedIn, useGuestAge } from './useGuestAge';

const PAGE_SIZE = 24;

const GuestMedicineCard = ({ medicine, age }) => {
  const { t } = useTranslation();
  const count = Number(medicine.pharmacy_count || 0);
  const img = imageUrl(medicine.image_url);
  const fit = ageSuitability(medicine, age);
  return (
    <Link
      to={`/medicines/${medicine.medicine_id}`}
      className="group bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden hover:border-[#007a55] hover:shadow-sm transition flex flex-col"
    >
      <div className="relative aspect-square bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
        {img ? <img src={img} alt="" loading="lazy" className="w-full h-full object-cover" /> : <Pill size={40} className="text-gray-300 dark:text-gray-600" />}
        {medicine.requires_prescription && (
          <span className="absolute top-2 left-2 text-[11px] font-bold px-2 py-0.5 rounded-md bg-red-50 text-red-700" title={t('guest.rxNeeded', 'Prescription needed')}>Rx</span>
        )}
      </div>
      <div className="p-3 flex flex-col gap-1.5 flex-grow">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white line-clamp-2 group-hover:text-[#007a55]">{medicineTitle(medicine)}</h3>
        {medicine.dosage_form && <p className="text-xs text-gray-500">{medicine.dosage_form}</p>}
        <MedicineTags medicine={medicine} maxIndications={1} />
        {fit === 'unsuitable' && <p className="text-xs font-semibold text-amber-700">{t('guest.notSuitable', 'Not suitable for your age')}</p>}
        <div className="mt-auto pt-2">
          <p className="text-sm font-bold text-[#007a55]">{t('patient.medicine.fromPrice', 'From {{price}}', { price: formatRwf(medicine.lowest_price) })}</p>
          <p className="text-xs text-gray-500 flex items-center gap-1">
            <Store size={12} /> {count === 1 ? t('guest.availableOne', 'Available at 1 pharmacy') : t('guest.availableMany', 'Available at {{count}} pharmacies', { count })}
          </p>
        </div>
      </div>
    </Link>
  );
};

/** Medicine search for visitors without an account. */
const GuestMarketplace = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const [draft, setDraft] = useState(q);
  const [medicines, setMedicines] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(0);
  // Scan a prescription photo: the medicines on it go into the search.
  const rxScan = usePrescriptionScan(setDraft);
  const guest = useGuestAge();

  useEffect(() => {
    setDraft((d) => (d.trim() === q ? d : q));
  }, [q]);

  useEffect(() => {
    if (draft === q) return undefined;
    const timer = setTimeout(() => setSearchParams(draft.trim() ? { q: draft.trim() } : {}, { replace: true }), 350);
    return () => clearTimeout(timer);
  }, [draft, q, setSearchParams]);

  const load = useCallback(async (offset) => {
    const myId = ++requestId.current;
    offset === 0 ? setLoading(true) : setLoadingMore(true);
    try {
      const res = await publicCatalogueService.search(q, PAGE_SIZE, offset);
      if (myId !== requestId.current) return;
      const rows = Array.isArray(res.data) ? res.data : [];
      setMedicines((prev) => (offset === 0 ? rows : [...prev, ...rows]));
      setTotal(Number(res.pagination?.total ?? rows.length));
      setError('');
    } catch (err) {
      if (myId === requestId.current) setError(err.message || t('patient.marketplace.loadError', 'Could not load medicines.'));
    } finally {
      if (myId === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [q, t]);

  useEffect(() => { load(0); }, [load]);

  if (isPatientSignedIn()) {
    return <Navigate to={`${PATIENT_DASHBOARD}/marketplace${q ? `?q=${encodeURIComponent(q)}` : ''}`} replace />;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      {guest.asking && <GuestAgeGate onDone={guest.done} />}

      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{t('guest.title', 'Find a medicine')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('guest.intro', 'Search what pharmacies on PharmaTrack have in stock right now. No account needed.')}</p>
      </div>

      <div className="flex gap-2 max-w-2xl">
      <div className="relative flex-grow">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="search"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t('guest.searchPlaceholder', 'Name, brand, or what it treats (e.g. fever)')}
          aria-label={t('patient.header.searchLabel', 'Search medicines')}
          className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl pl-10 pr-10 py-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55]"
        />
        {draft && (
          <button onClick={() => setDraft('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" aria-label={t('patient.search.clear', 'Clear search')}>
            <X size={18} />
          </button>
        )}
      </div>
        <ScanPrescriptionButton scan={rxScan} />
      </div>

      <div className="max-w-2xl">
        <PrescriptionMatchChips scan={rxScan} current={draft} onChoose={setDraft} />
      </div>

      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      {loading ? (
        <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" size={32} /></div>
      ) : medicines.length === 0 && !error ? (
        <div className="py-20 text-center">
          <Pill size={44} className="mx-auto text-gray-300" />
          <p className="mt-3 text-gray-500">{q ? t('patient.marketplace.noResults', 'No medicines found for “{{q}}”. Check the spelling or try what it treats.', { q }) : t('guest.empty', 'No medicines available yet.')}</p>
        </div>
      ) : (
        <>
          {q && <p className="text-sm text-gray-500">{total === 1 ? t('patient.marketplace.oneResult', '1 result for “{{q}}”', { q }) : t('patient.marketplace.results', '{{count}} results for “{{q}}”', { count: total, q })}</p>}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {medicines.map((m) => <GuestMedicineCard key={m.medicine_id} medicine={m} age={guest.age} />)}
          </div>
          {medicines.length < total && (
            <div className="flex justify-center">
              <button
                onClick={() => load(medicines.length)}
                disabled={loadingMore}
                className="px-5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-900 disabled:opacity-60"
              >
                {loadingMore ? t('patient.common.loading', 'Loading…') : t('patient.common.showMore', 'Show more')}

              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default GuestMarketplace;
