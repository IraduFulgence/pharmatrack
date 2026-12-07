import { useEffect, useState } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { KIGALI } from '../../utils/patient';

// Shared map pieces for the patient pages. OpenStreetMap tiles: free, no key.
// The "© OpenStreetMap" credit is required, so keep the attribution.
export const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// Drawn with CSS (no image files to bundle).
export const pharmacyIcon = (active = false) =>
  L.divIcon({
    className: '',
    html: `<div style="width:${active ? 38 : 30}px;height:${active ? 38 : 30}px;border-radius:50%;background:${active ? '#0B5D43' : '#007a55'};border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;color:white;font-weight:800;font-size:${active ? 18 : 15}px;">+</div>`,
    iconSize: [active ? 38 : 30, active ? 38 : 30],
    iconAnchor: [active ? 19 : 15, active ? 19 : 15],
  });

export const userIcon = L.divIcon({
  className: '',
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#2563EB;border:3px solid white;box-shadow:0 0 0 6px rgba(37,99,235,.25);"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

/** Moves the map to show all the given [lat, lng] points. */
export const FitBounds = ({ points, padding = 40 }) => {
  const map = useMap();
  const key = points.map((p) => p.join(',')).join(';');
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 15);
    else if (points.length > 1) map.fitBounds(points, { padding: [padding, padding] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key, padding]);
  return null;
};

/**
 * The patient's location from the browser. Falls back to Kigali when they say no or the
 * browser can't tell; `status` says which.
 */
export const useMyLocation = () => {
  const [state, setState] = useState({ location: null, status: 'locating' });

  const locate = () => {
    if (!navigator.geolocation) {
      setState({ location: KIGALI, status: 'unavailable' });
      return;
    }
    setState((s) => ({ ...s, status: 'locating' }));
    navigator.geolocation.getCurrentPosition(
      (pos) => setState({
        location: { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
        status: 'found',
      }),
      (err) => setState({ location: KIGALI, status: err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable' }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(locate, []);
  return { ...state, retry: locate };
};
