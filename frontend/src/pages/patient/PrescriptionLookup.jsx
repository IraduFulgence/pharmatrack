import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FileText, Search, Loader2, AlertTriangle, CheckCircle2, ChevronRight, User } from 'lucide-react';
import { patientService } from '../../services/patientService';
import MedicineTags from '../../components/patient/MedicineTags';
import { PATIENT_DASHBOARD, formatDateTime, medicineTitle, rxDraft } from '../../utils/patient';

const PrescriptionLookup = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = searchParams.get('reference') || rxDraft.get()?.reference || '';
  const [reference, setReference] = useState(initial);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const lookup = async (value) => {
    const ref = value.trim();
    if (!ref) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await patientService.lookupPrescription(ref);
      const found = res.data;
      setResult(found);
      setSearchParams({ reference: ref }, { replace: true });
      // Remember it for checkout (and, for a family member's prescription, who to order for).
      if (found?.prescription?.usable) {
        const rx = found.prescription;
        rxDraft.set(rx.prescription_reference, rx.for_family_member && rx.patient_id ? Number(rx.patient_id) : null);
      }
    } catch (err) {
      setError(err.message || t('patient.rx.notFound', 'Could not find that prescription.'));
    } finally {
      setLoading(false);
    }
  };

  // Opened with ?reference=… (e.g. from a link): look it up straight away.
  useEffect(() => {
    if (searchParams.get('reference')) lookup(searchParams.get('reference'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rx = result?.prescription;
  const items = result?.items || [];

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('patient.menu.prescription', 'My prescription')}</h1>
        <p className="text-sm text-gray-500 mt-1">
          {t('patient.rx.intro', 'Enter the prescription number your doctor gave you, or the code from the SMS, to see the medicines and order them.')}
        </p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); lookup(reference); }}
        className="flex flex-col sm:flex-row gap-3 max-w-2xl"
      >
        <div className="relative flex-grow">
          <FileText size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder={t('patient.cart.rxPlaceholder', 'Prescription number or SMS code')}
            aria-label={t('patient.cart.rxPlaceholder', 'Prescription number or SMS code')}
            autoFocus
            className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl pl-10 pr-4 py-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55]"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !reference.trim()}
          className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#007a55] text-white font-semibold hover:bg-[#006646] disabled:opacity-60"
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
          {t('patient.rx.find', 'Find')}
        </button>
      </form>

      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      {rx && (
        <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-gray-900 dark:text-white">{t('patient.orderDetail.prescription', 'Prescription')} {rx.prescription_reference}</p>
              <p className="text-xs text-gray-500">{t('patient.rx.issued', 'Issued {{date}}', { date: formatDateTime(rx.issued_date) })}</p>
              {rx.for_family_member && rx.patient_name && (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#007a55]">
                  <User size={13} /> {t('patient.rx.forMember', 'For {{name}}: your order will be placed for them', { name: rx.patient_name })}
                </p>
              )}
            </div>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${rx.usable ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'}`}>
              {rx.usable ? t('patient.rx.valid', 'Valid') : t(`patient.rx.status.${rx.status}`, rx.status)}
            </span>
          </div>

          {rx.problem && (
            <p className="mx-5 mt-4 flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 p-3 text-sm">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {t(`patient.rx.problem.${rx.status}`, rx.problem)}

            </p>
          )}

          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {items.map((item) => {
              const left = Number(item.remaining_quantity || 0);
              const canOrder = rx.usable && item.in_stock && left > 0;
              return (
                <li key={item.medicine_id} className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="min-w-0 flex-grow space-y-1.5">
                    <p className="font-semibold text-gray-900 dark:text-white">{medicineTitle(item)}</p>
                    {item.dosage_instructions && (
                      <p className="text-sm text-gray-700 dark:text-gray-300">{item.dosage_instructions}</p>
                    )}
                    <MedicineTags medicine={item} maxIndications={2} />
                    <p className="text-xs text-gray-500">
                      {t('patient.rx.prescribed', 'Prescribed {{count}}', { count: item.quantity })} · {t('patient.rx.collected', 'collected {{count}}', { count: item.dispensed_quantity })}
                      {Number(item.ordered_quantity) > 0 ? ` · ${t('patient.rx.inOpenOrders', 'in open orders {{count}}', { count: item.ordered_quantity })}` : ''} ·{' '}
                      <span className="font-semibold text-gray-700 dark:text-gray-300">{t('patient.rx.leftToOrder', '{{count}} left to order', { count: left })}</span>
                    </p>
                  </div>
                  {canOrder ? (
                    <Link
                      to={`${PATIENT_DASHBOARD}/medicines/${item.medicine_id}?qty=${left}`}
                      className="flex items-center justify-center gap-1 px-4 py-2.5 rounded-lg bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646] whitespace-nowrap"
                    >
                      {t('patient.rx.choosePharmacy', 'Choose pharmacy')} <ChevronRight size={16} />
                    </Link>
                  ) : (
                    <span className="text-sm text-gray-500 whitespace-nowrap">
                      {left <= 0 ? (
                        <span className="flex items-center gap-1"><CheckCircle2 size={16} className="text-[#007a55]" /> {t('patient.rx.nothingLeft', 'Nothing left')}</span>
                      ) : !item.in_stock ? t('patient.rx.notInStock', 'Not in stock right now') : ''}

                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
};

export default PrescriptionLookup;
