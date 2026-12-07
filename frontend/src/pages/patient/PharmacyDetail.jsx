import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import {
  ArrowLeft, MapPin, Phone, MessageCircle, Loader2, Footprints, Car, ExternalLink, Navigation, Pill, Search,
} from 'lucide-react';
import { patientService } from '../../services/patientService';
import { FitBounds, TILE_ATTRIBUTION, TILE_URL, pharmacyIcon, useMyLocation, userIcon } from '../../components/patient/map';
import {
  PATIENT_DASHBOARD, describeStep, externalDirectionsUrl, formatKm, formatMinutes, formatRwf, medicineTitle,
} from '../../utils/patient';

/** Straight-line distance in km (to pick walking or driving by default). */
const straightKm = (a, b) => {
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2
    + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};

const PharmacyDetail = () => {
  const { t } = useTranslation();
  const { pharmacyId } = useParams();
  const navigate = useNavigate();
  const { location, status } = useMyLocation();

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [filter, setFilter] = useState('');

  const [chosenMode, setChosenMode] = useState(null);
  const [route, setRoute] = useState(null);
  const [routeState, setRouteState] = useState('idle'); // idle | loading | ready | failed
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    patientService.getPharmacyMedicines(pharmacyId)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message || t('patient.pharmacy.loadError', 'Could not load this pharmacy.')));
  }, [pharmacyId, t]);

  const pharmacy = data?.pharmacy;
  const destination = useMemo(() => {
    const lat = Number(pharmacy?.latitude);
    const lng = Number(pharmacy?.longitude);
    return pharmacy && Number.isFinite(lat) && Number.isFinite(lng) ? { latitude: lat, longitude: lng } : null;
  }, [pharmacy]);

  // Only route from the patient's real position, not the Kigali fallback.
  const origin = status === 'found' ? location : null;
  const mode = chosenMode ?? (origin && destination && straightKm(origin, destination) < 1.5 ? 'walking' : 'driving');

  useEffect(() => {
    if (!origin || !destination) return undefined;
    let cancelled = false;
    setRouteState('loading');
    patientService.getRoute(origin, destination, mode)
      .then((res) => {
        if (cancelled) return;
        setRoute(res.data);
        setRouteState('ready');
      })
      .catch(() => {
        if (cancelled) return;
        setRoute(null);
        setRouteState('failed');
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin?.latitude, origin?.longitude, destination?.latitude, destination?.longitude, mode]);

  const openChat = async () => {
    setChatBusy(true);
    try {
      const res = await patientService.startChat(Number(pharmacyId));
      navigate(`${PATIENT_DASHBOARD}/messages/${res.data.chat_id}`);
    } catch (err) {
      setError(err.message || t('patient.pharmacy.chatError', 'Could not open the chat.'));
      setChatBusy(false);
    }
  };

  if (error && !data) {
    return (
      <div className="max-w-4xl mx-auto">
        <p className="text-red-600">{error}</p>
        <Link to={`${PATIENT_DASHBOARD}/pharmacies`} className="mt-3 inline-block text-sm font-medium text-[#007a55]">{t('patient.pharmacy.back', 'Back to pharmacies')}</Link>
      </div>
    );
  }
  if (!data) return <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" size={32} /></div>;

  const medicines = (data.medicines || []).filter((m) =>
    !filter.trim() || `${m.medicine_name} ${m.generic_name || ''} ${m.brand_name || ''}`.toLowerCase().includes(filter.trim().toLowerCase()));
  const path = route?.coordinates?.map((p) => [p.latitude, p.longitude]) || null;
  const points = [
    ...(destination ? [[destination.latitude, destination.longitude]] : []),
    ...(origin ? [[origin.latitude, origin.longitude]] : []),
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">
        <ArrowLeft size={16} /> {t('patient.common.back', 'Back')}
      </button>

      {/* Header */}
      <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center gap-4">
        <div className="min-w-0 flex-grow">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{pharmacy.pharmacy_name || t('patient.common.pharmacy', 'Pharmacy')}</h1>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
            {pharmacy.location_address && <span className="flex items-center gap-1"><MapPin size={14} />{pharmacy.location_address}</span>}
            {pharmacy.phone_number && <a href={`tel:${pharmacy.phone_number}`} className="flex items-center gap-1 hover:text-[#007a55]"><Phone size={14} />{pharmacy.phone_number}</a>}
          </div>
        </div>
        <button
          onClick={openChat}
          disabled={chatBusy}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#007a55] text-white text-sm font-semibold hover:bg-[#006646] disabled:opacity-60"
        >
          {chatBusy ? <Loader2 size={16} className="animate-spin" /> : <MessageCircle size={16} />} {t('patient.pharmacy.message', 'Message the pharmacy')}
        </button>
      </section>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      <div className="grid lg:grid-cols-5 gap-5 items-start">
        {/* Map and directions */}
        <section className="lg:col-span-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
          <div className="h-[340px] relative z-0 bg-gray-100 dark:bg-gray-800">
            {destination ? (
              <MapContainer center={[destination.latitude, destination.longitude]} zoom={15} className="h-full w-full" scrollWheelZoom>
                <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
                <FitBounds points={path && path.length > 1 ? path : points} />
                {path ? (
                  <Polyline positions={path} pathOptions={{ color: '#007a55', weight: 6, opacity: 0.85 }} />
                ) : origin ? (
                  <Polyline positions={points} pathOptions={{ color: '#007a55', weight: 4, dashArray: '8 8' }} />
                ) : null}
                {origin && <Marker position={[origin.latitude, origin.longitude]} icon={userIcon} />}
                <Marker position={[destination.latitude, destination.longitude]} icon={pharmacyIcon(true)} />
              </MapContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-gray-500">{t('patient.pharmacy.noLocation', "This pharmacy hasn't set its location yet.")}</div>
            )}
          </div>

          {destination && (
            <div className="p-5 space-y-4">
              {origin ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { key: 'walking', label: t('patient.pharmacy.walk', 'Walk'), icon: <Footprints size={16} /> },
                      { key: 'driving', label: t('patient.pharmacy.drive', 'Drive'), icon: <Car size={16} /> },
                    ].map((m) => (
                      <button
                        key={m.key}
                        onClick={() => setChosenMode(m.key)}
                        aria-pressed={mode === m.key}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border ${
                          mode === m.key ? 'bg-[#007a55] border-[#007a55] text-white' : 'border-gray-200 dark:border-gray-700 text-[#007a55]'
                        }`}
                      >
                        {m.icon}{m.label}
                      </button>
                    ))}
                    {routeState === 'ready' && route && (
                      <span className="ml-auto text-sm text-gray-700 dark:text-gray-300">
                        <strong className="text-lg text-gray-900 dark:text-white">{formatMinutes(route.duration_min)}</strong> · {route.distance_km.toFixed(1)} km
                      </span>
                    )}
                    {routeState === 'loading' && <Loader2 size={18} className="ml-auto animate-spin text-[#007a55]" />}
                  </div>

                  {routeState === 'failed' && (
                    <p className="text-sm text-amber-700 dark:text-amber-300">{t('patient.pharmacy.routeFailed', "The road route isn't available right now; the dashed line shows the direction.")}</p>
                  )}

                  {routeState === 'ready' && route?.steps?.length > 0 && (
                    <div>
                      <button onClick={() => setShowSteps((s) => !s)} className="flex items-center gap-2 text-sm font-semibold text-[#007a55]">
                        <Navigation size={16} /> {showSteps ? t('patient.pharmacy.hideSteps', 'Hide turn-by-turn directions') : t('patient.pharmacy.showSteps', 'Show turn-by-turn directions')}
                      </button>
                      {showSteps && (
                        <ol className="mt-3 space-y-2">
                          {route.steps.map((s, i) => (
                            <li key={i} className="flex gap-3 text-sm">
                              <span className="w-6 h-6 rounded-full bg-[#e6f4ef] text-[#007a55] text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                              <span className="text-gray-800 dark:text-gray-200">
                                {describeStep(s)}
                                {s.distance_m > 0 && <span className="text-gray-500"> · {formatKm(s.distance_m / 1000)}</span>}
                              </span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-500">
                  {status === 'locating' ? t('patient.pharmacies.locating', 'Finding your location…') : t('patient.pharmacy.allowLocation', 'Allow location for this site to see the route from where you are.')}
                </p>
              )}
              <a
                href={externalDirectionsUrl(destination)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-[#007a55]"
              >
                <ExternalLink size={15} /> {t('patient.pharmacy.openGoogleMaps', 'Open in Google Maps')}
              </a>
            </div>
          )}
        </section>

        {/* Medicines in stock */}
        <section className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 space-y-3">
            <h2 className="font-semibold text-gray-900 dark:text-white">{t('patient.pharmacy.inStockHere', 'In stock here ({{count}})', { count: data.medicine_count ?? (data.medicines || []).length })}</h2>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={t('patient.pharmacy.filter', 'Filter medicines')}
                aria-label={t('patient.pharmacy.filter', 'Filter medicines')}
                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg pl-9 pr-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55]"
              />
            </div>
          </div>
          {medicines.length === 0 ? (
            <p className="px-5 py-6 text-sm text-gray-500 text-center"><Pill size={32} className="mx-auto text-gray-300 mb-2" />{t('patient.pharmacy.noMedicines', 'No medicines to show.')}</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800 max-h-[480px] overflow-y-auto">
              {medicines.map((m) => (
                <li key={m.medicine_id}>
                  <Link to={`${PATIENT_DASHBOARD}/medicines/${m.medicine_id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {medicineTitle(m)}{m.requires_prescription && <span className="ml-1.5 text-[10px] font-bold text-red-600">Rx</span>}
                      </p>
                      <p className="text-xs text-gray-500">{m.dosage_form || ''}{m.dosage_form ? ' · ' : ''}{t('patient.pharmacy.available', '{{count}} available', { count: m.available_quantity })}</p>

                    </div>
                    <span className="text-sm font-semibold text-[#007a55] whitespace-nowrap">{formatRwf(m.lowest_price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default PharmacyDetail;
