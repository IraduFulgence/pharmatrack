import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { MapPin, Phone, Loader2, LocateFixed, ChevronRight, Store } from 'lucide-react';
import { patientService } from '../../services/patientService';
import { FitBounds, TILE_ATTRIBUTION, TILE_URL, pharmacyIcon, useMyLocation, userIcon } from '../../components/patient/map';
import { PATIENT_DASHBOARD, formatKm } from '../../utils/patient';

const Pharmacies = () => {
  const { t } = useTranslation();
  const { location, status, retry } = useMyLocation();
  const [pharmacies, setPharmacies] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!location) return;
    setPharmacies(null);
    patientService.getNearbyPharmacies(location.latitude, location.longitude)
      .then((res) => setPharmacies(res.pharmacies || res.data?.pharmacies || []))
      .catch((err) => setError(err.message || t('patient.pharmacies.loadError', 'Could not load pharmacies.')));
  }, [location, t]);

  const withCoords = (pharmacies || []).filter((p) => Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude)));
  const points = [
    ...(location ? [[location.latitude, location.longitude]] : []),
    ...withCoords.slice(0, 8).map((p) => [Number(p.latitude), Number(p.longitude)]),
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('patient.menu.pharmacies', 'Pharmacies near me')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('patient.pharmacies.intro', 'Approved pharmacies on PharmaTrack, nearest first.')}</p>
        </div>
        <button
          onClick={retry}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-900"
        >
          <LocateFixed size={16} /> {t('patient.pharmacies.useLocation', 'Use my location')}
        </button>
      </div>

      {(status === 'denied' || status === 'unavailable') && (
        <p className="rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 px-4 py-3 text-sm">
          {status === 'denied'
            ? t('patient.pharmacies.locationDenied', 'Location access is blocked, so distances are from Kigali city centre. Allow location for this site in your browser to see what is near you.')
            : t('patient.pharmacies.locationUnavailable', 'Your location could not be found, so distances are from Kigali city centre.')}
        </p>
      )}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      <div className="grid lg:grid-cols-5 gap-5 items-start">
        {/* Map */}
        <div className="lg:col-span-3 h-[360px] lg:h-[560px] rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800 relative z-0">
          {location ? (
            <MapContainer center={[location.latitude, location.longitude]} zoom={14} className="h-full w-full" scrollWheelZoom>
              <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
              <FitBounds points={points} />
              <Marker position={[location.latitude, location.longitude]} icon={userIcon}>
                <Popup>{status === 'found' ? t('patient.pharmacies.youAreHere', 'You are here') : t('patient.pharmacies.kigaliCentre', 'Kigali city centre')}</Popup>
              </Marker>
              {withCoords.map((p) => (
                <Marker
                  key={p.pharmacy_id}
                  position={[Number(p.latitude), Number(p.longitude)]}
                  icon={pharmacyIcon(selected === p.pharmacy_id)}
                  eventHandlers={{ click: () => setSelected(p.pharmacy_id) }}
                >
                  <Popup>
                    <strong>{p.pharmacy_name}</strong><br />
                    {t('patient.pharmacies.away', '{{distance}} away', { distance: formatKm(p.distance_km) })}<br />
                    <Link to={`${PATIENT_DASHBOARD}/pharmacies/${p.pharmacy_id}`}>{t('patient.pharmacies.open', 'Open pharmacy')}</Link>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-gray-500 gap-2">
              <Loader2 className="animate-spin" size={18} /> {t('patient.pharmacies.locating', 'Finding your location…')}
            </div>
          )}
        </div>

        {/* List */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl lg:max-h-[560px] overflow-y-auto">
          {pharmacies === null && !error && (
            <div className="py-16 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" size={28} /></div>
          )}
          {pharmacies && pharmacies.length === 0 && (
            <div className="py-16 text-center text-sm text-gray-500">
              <Store size={40} className="mx-auto text-gray-300 mb-2" /> {t('patient.pharmacies.none', 'No pharmacies found yet.')}

            </div>
          )}
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {(pharmacies || []).map((p) => (
              <li key={p.pharmacy_id}>
                <Link
                  to={`${PATIENT_DASHBOARD}/pharmacies/${p.pharmacy_id}`}
                  onMouseEnter={() => setSelected(p.pharmacy_id)}
                  className={`flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 ${selected === p.pharmacy_id ? 'bg-[#e6f4ef]/60 dark:bg-[#007a55]/10' : ''}`}
                >
                  <div className="min-w-0 flex-grow">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{p.pharmacy_name}</p>
                    {p.location_address && <p className="text-xs text-gray-500 flex items-center gap-1 truncate"><MapPin size={12} />{p.location_address}</p>}
                    {p.phone_number && <p className="text-xs text-gray-500 flex items-center gap-1"><Phone size={12} />{p.phone_number}</p>}
                  </div>
                  <span className="text-xs font-semibold text-[#007a55] whitespace-nowrap">{formatKm(p.distance_km)}</span>
                  <ChevronRight size={16} className="text-gray-400 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Pharmacies;
