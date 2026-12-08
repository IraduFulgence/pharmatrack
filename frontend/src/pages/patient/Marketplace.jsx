import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, X, Pill, Loader2 } from 'lucide-react';
import { patientService } from '../../services/patientService';
import MedicineTags from '../../components/patient/MedicineTags';
import { PrescriptionMatchChips, ScanPrescriptionButton, usePrescriptionScan } from '../../components/prescription/PrescriptionScan';
import { PATIENT_DASHBOARD, formatRwf, imageUrl, medicineTitle } from '../../utils/patient';

const PAGE_SIZE = 24;

const MedicineCard = ({ medicine }) => {
  const { t } = useTranslation();
  const count = Number(medicine.pharmacy_count || 0);
  const img = imageUrl(medicine.image_url);
  return (
    <Link
      to={`${PATIENT_DASHBOARD}/medicines/${medicine.medicine_id}`}
      className="group bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden hover:border-[#007a55] hover:shadow-sm transition flex flex-col"
    >
      <div className="relative aspect-square bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
        {img ? (
          <img src={img} alt="" loading="lazy" className="w-full h-full object-cover" />
        ) : (
          <Pill size={40} className="text-gray-300 dark:text-gray-600" />
        )}
        {medicine.requires_prescription && (
          <span className="absolute top-2 left-2 text-[11px] font-bold px-2 py-0.5 rounded-md bg-red-50 text-red-700" title={t('patient.medicine.rxRequired', 'Prescription required')}>
            Rx
          </span>
        )}
      </div>
      <div className="p-3 flex flex-col gap-1.5 flex-grow">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white line-clamp-2 group-hover:text-[#007a55]">
          {medicineTitle(medicine)}
        </h3>
        {medicine.dosage_form && <p className="text-xs text-gray-500">{medicine.dosage_form}</p>}
        <MedicineTags medicine={medicine} maxIndications={1} />
        <div className="mt-auto pt-2">
          <p className="text-sm font-bold text-[#007a55]">{t('patient.medicine.fromPrice', 'From {{price}}', { price: formatRwf(medicine.lowest_price) })}</p>
          <p className="text-xs text-gray-500">{count === 1 ? t('patient.medicine.onePharmacy', '1 pharmacy') : t('patient.medicine.pharmacies', '{{count}} pharmacies', { count })}</p>
        </div>
      </div>
    </Link>
  );
};

const Marketplace = () => {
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

  // Keep the box in sync when the search comes from the header or a link.
  // (Leave the box alone when it already matches, so a space being typed isn't trimmed away.)
  useEffect(() => {
    setDraft((d) => (d.trim() === q ? d : q));
  }, [q]);

  // Search as the patient types (debounced), keeping the search in the address bar.
  useEffect(() => {
    if (draft === q) return undefined;
    const timer = setTimeout(() => {
      setSearchParams(draft.trim() ? { q: draft.trim() } : {}, { replace: true });
    }, 350);
    return () => clearTimeout(timer);
  }, [draft, q, setSearchParams]);

  const load = useCallback(async (offset) => {
    const myId = ++requestId.current;
    offset === 0 ? setLoading(true) : setLoadingMore(true);
    try {
      const res = await patientService.getMedicines(q, PAGE_SIZE, offset);
      if (myId !== requestId.current) return; // a newer search is running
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

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('patient.menu.findMedicines', 'Find medicines')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('patient.marketplace.inStockOnly', 'Only medicines that a pharmacy has in stock right now are shown.')}</p>
      </div>

      <div className="flex gap-2 max-w-2xl">
      <div className="relative flex-grow">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="search"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t('patient.marketplace.searchPlaceholder', 'Search by name, brand, or what it treats (e.g. fever)')}
          aria-label={t('patient.header.searchLabel', 'Search medicines')}
          autoFocus
          className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl pl-10 pr-10 py-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55]"
        />
        {draft && (
          <button
            onClick={() => setDraft('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            aria-label={t('patient.search.clear', 'Clear search')}
          >
            <X size={18} />
          </button>
        )}
      </div>
        <ScanPrescriptionButton scan={rxScan} />
      </div>

      <div className="max-w-2xl">
        <PrescriptionMatchChips scan={rxScan} current={draft} onChoose={setDraft} />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {loading ? (
        <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" size={32} /></div>
      ) : medicines.length === 0 && !error ? (
        <div className="py-20 text-center">
          <Pill size={44} className="mx-auto text-gray-300" />
          <p className="mt-3 text-gray-500">
            {q
              ? t('patient.marketplace.noResults', 'No medicines found for “{{q}}”. Check the spelling or try what it treats.', { q })
              : t('patient.marketplace.empty', 'No pharmacy has medicines available online yet.')}
          </p>
        </div>
      ) : (
        <>
          {q && <p className="text-sm text-gray-500">{total === 1 ? t('patient.marketplace.oneResult', '1 result for “{{q}}”', { q }) : t('patient.marketplace.results', '{{count}} results for “{{q}}”', { count: total, q })}</p>}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {medicines.map((m) => <MedicineCard key={m.medicine_id} medicine={m} />)}
          </div>
          {medicines.length < total && (
            <div className="flex justify-center">
              <button
                onClick={() => load(medicines.length)}
                disabled={loadingMore}
                className="px-5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-900 disabled:opacity-60"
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

export default Marketplace;
