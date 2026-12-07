import React, { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Pill, Loader2, FileText, Info, Store, UserRound } from 'lucide-react';
import { publicCatalogueService } from '../../services/publicCatalogueService';
import MedicineTags from '../../components/patient/MedicineTags';
import GuestAgeGate from '../../components/guest/GuestAgeGate';
import AccountPrompt from '../../components/guest/AccountPrompt';
import { ageSuitability } from '../../utils/guestAge';
import { PATIENT_DASHBOARD, formatRwf, imageUrl, medicineTitle } from '../../utils/patient';
import { isPatientSignedIn, useGuestAge } from './useGuestAge';

/** A medicine for visitors without an account: what it is, and how widely it's available. */
const GuestMedicine = () => {
  const { t } = useTranslation();
  const { medicineId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const guest = useGuestAge();

  useEffect(() => {
    setData(null);
    setError('');
    publicCatalogueService.getMedicine(medicineId)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message || t('patient.medicine.loadError', 'Could not load this medicine.')));
  }, [medicineId, t]);

  if (isPatientSignedIn()) return <Navigate to={`${PATIENT_DASHBOARD}/medicines/${medicineId}`} replace />;

  const back = (
    <Link to="/medicines" className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">
      <ArrowLeft size={16} /> {t('guest.allMedicines', 'All medicines')}
    </Link>
  );

  if (error) return <div className="max-w-4xl mx-auto px-4 py-8 space-y-3">{back}<p className="text-red-600">{error}</p></div>;
  if (!data) return <div className="py-24 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" size={32} /></div>;

  const { medicine, availability } = data;
  const img = imageUrl(medicine.image_url);
  const fit = ageSuitability(medicine, guest.age);
  const returnTo = `${PATIENT_DASHBOARD}/medicines/${medicine.medicine_id}`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {guest.asking && <GuestAgeGate onDone={guest.done} />}
      {back}

      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-56 aspect-square rounded-xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center overflow-hidden shrink-0">
          {img ? <img src={img} alt="" className="w-full h-full object-cover" /> : <Pill size={56} className="text-gray-300 dark:text-gray-600" />}
        </div>
        <div className="space-y-3 min-w-0">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{medicineTitle(medicine)}</h1>
            <p className="text-sm text-gray-500">{[medicine.generic_name, medicine.brand_name, medicine.dosage_form].filter(Boolean).join(' · ')}</p>
          </div>
          <MedicineTags medicine={medicine} maxIndications={6} />
          {medicine.requires_prescription && (
            <p className="flex items-start gap-2 text-sm text-red-700 bg-red-50 dark:bg-red-500/10 dark:text-red-300 rounded-lg p-3">
              <FileText size={16} className="mt-0.5 shrink-0" />
              {t('guest.rxNotice', "Prescription needed. You'll give your prescription number or a photo of it when ordering.")}
            </p>
          )}
          {medicine.description && <p className="text-sm text-gray-700 dark:text-gray-300">{medicine.description}</p>}
          {medicine.dosage_notes && fit === 'ok' && (
            <p className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
              <Info size={16} className="mt-0.5 shrink-0 text-[#007a55]" />
              <span><span className="font-semibold">{t('patient.medicine.usualDosage', 'Usual dosage:')} </span>{medicine.dosage_notes} {t('patient.medicine.followAdvice', "Follow your doctor's or pharmacist's advice.")}</span>
            </p>
          )}
        </div>
      </section>

      {fit === 'unsuitable' ? (
        <p className="rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 px-4 py-3 text-sm">
          {t('guest.unsuitableNotice', "This medicine isn't suitable for your age. Ask a pharmacist or doctor about alternatives.")}
        </p>
      ) : fit === 'unknown' ? (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-3">
          <span>{t('guest.unknownAge', 'Add your date of birth to see whether this medicine is suitable for you.')}</span>
          <button onClick={guest.ask} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-semibold">
            <UserRound size={14} /> {t('guest.addDob', 'Add date of birth')}
          </button>
        </div>
      ) : (
        <>
          <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#e6f4ef] text-[#007a55] flex items-center justify-center shrink-0"><Store size={22} /></div>
            {availability.in_stock ? (
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {availability.pharmacy_count === 1
                    ? t('guest.availableOne', 'Available at 1 pharmacy')
                    : t('guest.availableMany', 'Available at {{count}} pharmacies', { count: availability.pharmacy_count })}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {availability.lowest_price === availability.highest_price
                    ? formatRwf(availability.lowest_price)
                    : `${formatRwf(availability.lowest_price)} – ${formatRwf(availability.highest_price)}`}
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-300">{t('patient.medicine.noneInStock', 'No pharmacy has this medicine in stock right now.')}</p>

            )}
          </section>
          {availability.in_stock && <AccountPrompt returnTo={returnTo} />}
        </>
      )}
    </div>
  );
};

export default GuestMedicine;
