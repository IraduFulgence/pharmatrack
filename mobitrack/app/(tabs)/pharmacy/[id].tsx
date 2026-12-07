import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import {
  Camera,
  type CameraRef,
  LineLayer,
  MapView,
  MarkerView,
  ShapeSource,
  UserLocation,
} from '@maplibre/maplibre-react-native';
import * as Location from 'expo-location';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Ionicons,
  FontAwesome5,
  Feather,
  MaterialCommunityIcons,
} from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useLocation } from '@/hooks/useLocation';
import { chatService } from '@/src/api/chat/chatService';
import {
  directionsService,
  Route,
  RoutePoint,
  TravelMode,
} from '@/src/api/directions/directionsService';
import {
  cumulativeDistances,
  describeStep,
  formatDistance,
  MANEUVER_ICONS,
  metersBetween,
  routeProgress,
  RouteProgress,
} from '@/src/navigation/routeProgress';

/**
 * Free OpenStreetMap-based map style: no account, no key, no card.
 * The "© OpenStreetMap" credit in the corner is required, so keep attribution on.
 */
const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
/** Space around the route when showing the whole trip: [top, right, bottom, left]. */
const MAP_PADDING = [100, 50, 320, 50];

/** MapLibre takes [longitude, latitude]. */
const lngLat = (p: RoutePoint): [number, number] => [p.longitude, p.latitude];

const lineFeature = (points: RoutePoint[]): GeoJSON.Feature<GeoJSON.LineString> => ({
  type: 'Feature',
  properties: {},
  geometry: { type: 'LineString', coordinates: points.map(lngLat) },
});
/** Closer than this to the pharmacy counts as arrived. */
const ARRIVAL_M = 30;
/** Further than this from the route (plus GPS inaccuracy) counts as off route. */
const OFF_ROUTE_M = 50;
/** Wait at least this long between new routes, to protect the routing quota. */
const REROUTE_GAP_MS = 15_000;
/** Shorter trips default to walking. */
const WALKING_DEFAULT_M = 1500;
const KEEP_AWAKE_TAG = 'pharmacy-navigation';

const formatDuration = (seconds: number) => {
  const min = Math.max(1, Math.round(seconds / 60));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
};

const clockTime = (date: Date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

export default function PharmacyDetailScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  // Plain-signature wrapper for the navigation helpers.
  const translate = (key: string, fallback: string, options?: Record<string, unknown>) =>
    String(t(key, { defaultValue: fallback, ...options }));
  const {
    location: userLocation,
    hasPermission,
    requestlocation,
    openSetting,
    isLoading: isLocating,
  } = useLocation();

  const cameraRef = useRef<CameraRef>(null);

  const params = useLocalSearchParams();

  const getString = (v: string | string[] | undefined, fallback = '') =>
    Array.isArray(v) ? v[0] ?? fallback : v ?? fallback;

  const pharmacy = useMemo(
    () => ({
      id: getString(params.id),
      name: getString(params.name, 'Pharmacy'),
      address: getString(params.address, 'Kigali'),
      latitude: Number(getString(params.latitude)),
      longitude: Number(getString(params.longitude)),
    }),
    [
      params.id,
      params.name,
      params.address,
      params.latitude,
      params.longitude,
    ]
  );

  const hasValidCoords =
    Number.isFinite(pharmacy.latitude) && Number.isFinite(pharmacy.longitude);

  const [isMapReady, setIsMapReady] = useState(false);
  const [isOpeningChat, setIsOpeningChat] = useState(false);

  // Route
  const [chosenMode, setChosenMode] = useState<TravelMode | null>(null);
  const [routeFrom, setRouteFrom] = useState<RoutePoint | null>(null); // set when rerouting
  const [route, setRoute] = useState<Route | null>(null);
  const [isRouting, setIsRouting] = useState(false);
  const [routeError, setRouteError] = useState(false);

  // Navigation
  const [isNavigating, setIsNavigating] = useState(false);
  const [livePosition, setLivePosition] = useState<Location.LocationObject | null>(null);
  const [progress, setProgress] = useState<RouteProgress | null>(null);
  const [arrived, setArrived] = useState(false);
  const isNavigatingRef = useRef(false);
  const hintIndexRef = useRef(0);
  const offRouteCountRef = useRef(0);
  const lastRerouteRef = useRef(0);
  isNavigatingRef.current = isNavigating;

  // Opens (or reuses) this patient's conversation with the pharmacy, then shows it.
  const openChat = async () => {
    const pharmacyId = Number(pharmacy.id);
    if (!Number.isInteger(pharmacyId) || pharmacyId <= 0 || isOpeningChat) return;
    setIsOpeningChat(true);
    try {
      const res = await chatService.startChat(pharmacyId);
      router.push({
        pathname: '/chat/[id]',
        params: { id: String(res.data.chat_id), name: res.data.pharmacy_name || pharmacy.name },
      });
    } catch (err: any) {
      Alert.alert(t('chat.openFailedTitle', 'Could not open chat'), err?.message || '');
    } finally {
      setIsOpeningChat(false);
    }
  };

  const origin = userLocation
    ? {
        latitude: userLocation.coords.latitude,
        longitude: userLocation.coords.longitude,
      }
    : null;

  const destination = hasValidCoords
    ? { latitude: pharmacy.latitude, longitude: pharmacy.longitude }
    : null;

  // Walk to nearby pharmacies, drive to far ones, unless the patient picks.
  const straightLineM = origin && destination ? metersBetween(origin, destination) : null;
  const mode: TravelMode =
    chosenMode ?? (straightLineM !== null && straightLineM < WALKING_DEFAULT_M ? 'walking' : 'driving');

  // Ask for the road route. Rounded to about 11 m so GPS jitter doesn't trigger new requests.
  const from = routeFrom ?? origin;
  const fromKey = from ? `${from.latitude.toFixed(4)},${from.longitude.toFixed(4)}` : null;
  useEffect(() => {
    if (!from || !destination) return;
    let cancelled = false;
    setIsRouting(true);
    directionsService
      .getRoute(from, destination, mode)
      .then((r) => {
        if (cancelled) return;
        setRoute(r);
        setRouteError(false);
        hintIndexRef.current = 0;
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('Directions error:', err?.message);
        // While navigating, keep following the old route rather than losing it.
        if (!isNavigatingRef.current) {
          setRoute(null);
          setRouteError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setIsRouting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fromKey, mode, destination?.latitude, destination?.longitude]);

  const cumulative = useMemo(() => (route ? cumulativeDistances(route.coordinates) : []), [route]);

  const fitRoute = () => {
    if (!cameraRef.current || !origin || !destination) return;
    const points = route?.coordinates ?? [origin, destination];
    const lngs = points.map((p) => p.longitude);
    const lats = points.map((p) => p.latitude);
    cameraRef.current.fitBounds(
      [Math.max(...lngs), Math.max(...lats)], // north-east
      [Math.min(...lngs), Math.min(...lats)], // south-west
      MAP_PADDING,
      800,
    );
  };

  // Show the whole trip, except while navigating (then the camera follows the patient).
  useEffect(() => {
    if (isMapReady && !isNavigating) fitRoute();
  }, [isMapReady, isNavigating, route, destination?.latitude, destination?.longitude]);

  // Live GPS only while navigating. The screen stays on, and both stop when navigation ends
  // or the patient leaves this screen.
  useEffect(() => {
    if (!isNavigating) return;
    let subscription: Location.LocationSubscription | null = null;
    let stopped = false;

    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => undefined);
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 5 },
      setLivePosition,
    )
      .then((sub) => {
        if (stopped) sub.remove();
        else subscription = sub;
      })
      .catch(() => {
        setIsNavigating(false);
        Alert.alert(t('nav.gpsFailed', 'Could not follow your location. Check that location is on.'));
      });

    return () => {
      stopped = true;
      subscription?.remove();
      Promise.resolve(deactivateKeepAwake(KEEP_AWAKE_TAG)).catch(() => undefined);
    };
  }, [isNavigating]);

  // Each GPS update: where are we on the route, follow with the camera, reroute or arrive.
  useEffect(() => {
    if (!isNavigating || !livePosition || !route || !destination) return;
    const position = {
      latitude: livePosition.coords.latitude,
      longitude: livePosition.coords.longitude,
    };

    const p = routeProgress(route.coordinates, cumulative, route.steps, position, hintIndexRef.current);
    hintIndexRef.current = p.segmentIndex;
    setProgress(p);

    if (metersBetween(position, destination) < ARRIVAL_M || p.remainingM < 15) {
      setIsNavigating(false);
      setArrived(true);
      setProgress(null);
      return;
    }

    // Heading is only meaningful while moving.
    const { heading, speed } = livePosition.coords;
    cameraRef.current?.setCamera({
      centerCoordinate: lngLat(position),
      pitch: 45,
      zoomLevel: 17,
      animationDuration: 800,
      animationMode: 'easeTo',
      ...(heading != null && heading >= 0 && (speed ?? 0) > 0.5 ? { heading } : {}),
    });

    // Off route on two fixes in a row (one bad GPS reading isn't enough): get a new route from here.
    const accuracy = Math.min(livePosition.coords.accuracy ?? 0, 30);
    offRouteCountRef.current = p.offRouteM > OFF_ROUTE_M + accuracy ? offRouteCountRef.current + 1 : 0;
    if (offRouteCountRef.current >= 2 && Date.now() - lastRerouteRef.current > REROUTE_GAP_MS) {
      lastRerouteRef.current = Date.now();
      offRouteCountRef.current = 0;
      setRouteFrom(position);
    }
  }, [livePosition]);

  const startNavigation = () => {
    if (!route) return;
    hintIndexRef.current = 0;
    offRouteCountRef.current = 0;
    setArrived(false);
    setProgress(null);
    setLivePosition(null);
    setIsNavigating(true);
    if (origin) {
      cameraRef.current?.setCamera({
        centerCoordinate: lngLat(origin),
        pitch: 45,
        zoomLevel: 17,
        animationDuration: 800,
        animationMode: 'easeTo',
      });
    }
  };

  const endNavigation = () => {
    setIsNavigating(false);
    setProgress(null);
    setLivePosition(null);
  };

  // Backup only: hand over to the phone's own maps app (Google Maps or Apple Maps).
  const openExternalNavigation = () => {
    if (!destination) return;
    const latLng = `${destination.latitude},${destination.longitude}`;
    const label = encodeURIComponent(pharmacy.name);
    const url = Platform.select({
      // Apple's documented link; it opens the Maps app with directions to the pharmacy.
      ios: `https://maps.apple.com/?daddr=${latLng}&q=${label}`,
      android: `geo:0,0?q=${latLng}(${label})`,
      default: `https://www.openstreetmap.org/directions?route=%3B${encodeURIComponent(latLng)}`,
    });
    Linking.openURL(url).catch(() =>
      Alert.alert(t('pharmacy.noMapsApp', 'No maps app found on this phone.')),
    );
  };

  if (!hasValidCoords) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={40} color="#EF4444" />
          <Text style={styles.loadingText}>
            {t('pharmacy.invalidCoords', 'Invalid pharmacy location.')}
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={() => router.back()}
          >
            <Text style={styles.permissionButtonText}>
              {t('common.goBack', 'Go back')}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (hasPermission === null || (hasPermission && !userLocation) || isLocating) {
    // Permission is still being determined, or granted but locating
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#007a55" />
          <Text style={styles.loadingText}>
            {t('pharmacy.gettingLocation', 'Getting your location...')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (hasPermission === false) {
    // Explicitly denied (or GPS disabled)
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Ionicons name="location-outline" size={40} color="#F59E0B" />
          <Text style={styles.loadingText}>
            {t(
              'pharmacy.locationDenied',
              'Location permission is required to show the route.'
            )}
          </Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <TouchableOpacity
              style={styles.permissionButton}
              onPress={requestlocation}
            >
              <Text style={styles.permissionButtonText}>
                {t('pharmacy.retry', 'Try again')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.permissionButton, { backgroundColor: '#344054' }]}
              onPress={openSetting}
            >
              <Text style={styles.permissionButtonText}>
                {t('pharmacy.openSettings', 'Open settings')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!origin || !destination) return null;

  // While navigating, draw only the part of the route still ahead.
  const linePath =
    route && isNavigating && progress
      ? [progress.snapped, ...route.coordinates.slice(progress.segmentIndex + 1)]
      : route?.coordinates ?? null;

  const nextStep = progress?.nextStep ?? null;
  const remainingS = progress ? progress.remainingS : route ? route.duration_min * 60 : null;
  const remainingM = progress ? progress.remainingM : route ? route.distance_km * 1000 : null;
  const timeLabel =
    mode === 'walking' ? t('pharmacy.walkTime', 'Walk time') : t('pharmacy.driveTime', 'Drive time');

  return (
    <SafeAreaView style={styles.container}>
      {/* Map View */}
      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          mapStyle={MAP_STYLE_URL}
          onDidFinishLoadingMap={() => setIsMapReady(true)}
          logoEnabled={false}
          attributionEnabled={true}
          compassEnabled={isNavigating}
        >
          <Camera
            ref={cameraRef}
            defaultSettings={{ centerCoordinate: lngLat(origin), zoomLevel: 14 }}
          />

          {/* The patient's live position (blue dot, with direction while navigating) */}
          <UserLocation visible showsUserHeadingIndicator={isNavigating} />

          {/* Road route (OpenStreetMap, via our backend) */}
          {linePath ? (
            <ShapeSource id="route" shape={lineFeature(linePath)}>
              <LineLayer
                id="route-line"
                style={{
                  lineColor: '#007a55',
                  lineWidth: isNavigating ? 7 : 5,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
            </ShapeSource>
          ) : (
            // Straight dashed line while the route loads, or if it can't be found
            <ShapeSource id="straight-line" shape={lineFeature([origin, destination])}>
              <LineLayer
                id="straight-line-layer"
                style={{ lineColor: '#007a55', lineWidth: 4, lineDasharray: [2, 1.5] }}
              />
            </ShapeSource>
          )}

          {/* Where the patient started (the live dot takes over while navigating) */}
          {!isNavigating && (
            <MarkerView coordinate={lngLat(origin)} anchor={{ x: 0.5, y: 0.5 }}>
              <View style={styles.userDot} />
            </MarkerView>
          )}

          {/* The pharmacy */}
          <MarkerView coordinate={lngLat(destination)} anchor={{ x: 0.5, y: 0.5 }} allowOverlap>
            <View style={styles.markerContainer}>
              <FontAwesome5 name="clinic-medical" size={20} color="white" />
            </View>
          </MarkerView>
        </MapView>

        {/* Next turn, while navigating */}
        {isNavigating && (
          <View style={styles.turnBanner}>
            {nextStep && progress ? (
              <>
                <MaterialCommunityIcons
                  name={MANEUVER_ICONS[nextStep.type as keyof typeof MANEUVER_ICONS] ?? 'navigation'}
                  size={40}
                  color="white"
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.turnDistance}>{formatDistance(progress.distanceToNextM)}</Text>
                  <Text style={styles.turnText} numberOfLines={2}>{describeStep(nextStep, translate)}</Text>
                </View>
              </>
            ) : (
              <>
                <ActivityIndicator color="white" />
                <Text style={styles.turnText}>
                  {isRouting ? t('nav.rerouting', 'Finding a new route…') : t('nav.locating', 'Finding your position…')}
                </Text>
              </>
            )}
          </View>
        )}
      </View>

      {/* Bottom Info Sheet */}
      <View style={styles.bottomSheet}>
        {isNavigating ? (
          <>
            {/* Navigating: what's left, and the way out */}
            <View style={styles.navSummary}>
              <View>
                <Text style={styles.navTime}>
                  {remainingS !== null ? formatDuration(remainingS) : '--'}
                </Text>
                <Text style={styles.navMeta}>
                  {[
                    remainingM !== null ? formatDistance(remainingM) : null,
                    remainingS !== null
                      ? t('nav.arriveAt', 'arrive {{time}}', { time: clockTime(new Date(Date.now() + remainingS * 1000)) })
                      : null,
                  ].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Text style={styles.navPharmacy} numberOfLines={1}>{pharmacy.name}</Text>
            </View>
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.endButton} onPress={endNavigation}>
                <Feather name="x" size={20} color="#B42318" />
                <Text style={styles.endButtonText}>{t('nav.end', 'End')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={openExternalNavigation}
                accessibilityLabel={t('pharmacy.openInMaps', 'Open in maps app')}
              >
                <MaterialCommunityIcons name="open-in-new" size={22} color="#007a55" />
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            {/* Header Row */}
            <View style={styles.sheetHeader}>
              <View style={styles.pharmacyInfo}>
                <Text style={styles.pharmacyName}>{pharmacy.name}</Text>
                <View style={styles.addressRow}>
                  <Feather name="map-pin" size={14} color="#667085" />
                  <Text style={styles.pharmacyAddress} numberOfLines={1}>
                    {pharmacy.address}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.chatButton}
                onPress={openChat}
                disabled={isOpeningChat}
              >
                {isOpeningChat ? (
                  <ActivityIndicator size="small" color="#007a55" />
                ) : (
                  <Feather name="message-circle" size={22} color="#007a55" />
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.divider} />

            {arrived && (
              <View style={styles.arrivedCard}>
                <MaterialCommunityIcons name="flag-checkered" size={22} color="#007a55" />
                <Text style={styles.arrivedText}>
                  {t('nav.arrived', 'You have arrived at {{name}}.', { name: pharmacy.name })}
                </Text>
              </View>
            )}

            {/* Walk or drive */}
            <View style={styles.modeRow}>
              {(['walking', 'driving'] as TravelMode[]).map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.modePill, mode === m && styles.modePillActive]}
                  onPress={() => {
                    setChosenMode(m);
                    setRouteFrom(null);
                  }}
                >
                  <MaterialCommunityIcons
                    name={m === 'walking' ? 'walk' : 'car'}
                    size={18}
                    color={mode === m ? 'white' : '#007a55'}
                  />
                  <Text style={[styles.modeText, mode === m && styles.modeTextActive]}>
                    {m === 'walking' ? t('nav.walk', 'Walk') : t('nav.drive', 'Drive')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Route Stats Row */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>{t('pharmacy.distance', 'Distance')}</Text>
                <Text style={styles.statValue}>
                  {route ? `${route.distance_km.toFixed(1)} km` : '-- km'}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>{timeLabel}</Text>
                <Text style={styles.statValue}>
                  {route ? formatDuration(route.duration_min * 60) : '-- min'}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>{t('pharmacy.status', 'Status')}</Text>
                <Text style={[styles.statValue, { color: '#007a55' }]}>{t('pharmacy.open', 'Open')}</Text>
              </View>
            </View>

            {routeError && (
              <Text style={styles.routeErrorText}>
                {t(
                  'pharmacy.routeUnavailable',
                  'Road route unavailable, showing a straight line. You can still open your maps app.'
                )}
              </Text>
            )}

            {/* Action Buttons */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.primaryButton, !route && styles.primaryButtonDisabled]}
                onPress={startNavigation}
                disabled={!route}
              >
                {isRouting && !route ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Feather name="navigation" size={20} color="white" />
                )}
                <Text style={styles.primaryButtonText}>
                  {arrived ? t('nav.navigateAgain', 'Navigate again') : t('nav.start', 'Start navigation')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={openExternalNavigation}
                accessibilityLabel={t('pharmacy.openInMaps', 'Open in maps app')}
              >
                {/* Backup: opens the phone's own maps app */}
                <MaterialCommunityIcons name="open-in-new" size={22} color="#007a55" />
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9F9' },
  mapContainer: { flex: 1 },
  map: { width: '100%', height: '100%' },

  /* Custom Marker */
  markerContainer: {
    backgroundColor: '#007a55',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  userDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#2563EB',
    borderWidth: 3,
    borderColor: 'white',
  },

  /* Next-turn banner */
  turnBanner: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 40 : 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#0B5D43',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  turnDistance: { color: 'white', fontSize: 24, fontWeight: '800' },
  turnText: { color: '#D1FADF', fontSize: 16, fontWeight: '600', flexShrink: 1 },

  /* Bottom Sheet */
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  pharmacyInfo: { flex: 1, marginRight: 16 },
  pharmacyName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F2926',
    marginBottom: 6,
  },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pharmacyAddress: { fontSize: 14, color: '#667085', flex: 1 },

  chatButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e6f4ef',
    justifyContent: 'center',
    alignItems: 'center',
  },

  divider: { height: 1, backgroundColor: '#F2F4F7', marginBottom: 16 },

  /* Arrived */
  arrivedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ECFDF3',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  arrivedText: { flex: 1, color: '#05603A', fontWeight: '700' },

  /* Walk / drive */
  modeRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A6D8C4',
    backgroundColor: 'white',
  },
  modePillActive: { backgroundColor: '#007a55', borderColor: '#007a55' },
  modeText: { color: '#007a55', fontWeight: '700' },
  modeTextActive: { color: 'white' },

  /* Stats Row */
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8F9F9',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  statBox: { alignItems: 'center', flex: 1 },
  statLabel: {
    fontSize: 12,
    color: '#667085',
    fontWeight: '500',
    marginBottom: 4,
  },
  statValue: { fontSize: 16, fontWeight: '800', color: '#0F2926' },

  routeErrorText: {
    fontSize: 12,
    color: '#B45309',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    borderRadius: 10,
    padding: 10,
    marginBottom: 16,
    textAlign: 'center',
  },

  /* Navigating summary */
  navSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  navTime: { fontSize: 26, fontWeight: '800', color: '#007a55' },
  navMeta: { fontSize: 14, color: '#667085', marginTop: 2 },
  navPharmacy: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: '#0F2926', textAlign: 'right' },

  /* Action Row */
  actionRow: { flexDirection: 'row', gap: 12 },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#007a55',
    paddingVertical: 18,
    borderRadius: 16,
    gap: 10,
    shadowColor: '#007a55',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    elevation: 5,
  },
  primaryButtonDisabled: { opacity: 0.5 },
  primaryButtonText: { color: 'white', fontSize: 16, fontWeight: '700' },
  endButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 18,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FDA29B',
    backgroundColor: '#FEF3F2',
  },
  endButtonText: { color: '#B42318', fontSize: 16, fontWeight: '700' },
  secondaryButton: {
    width: 58,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e6f4ef',
    borderRadius: 16,
  },

  /* Loading State */
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: {
    marginTop: 12,
    color: '#667085',
    fontWeight: '500',
    textAlign: 'center',
  },
  permissionButton: {
    backgroundColor: '#007a55',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permissionButtonText: { color: 'white', fontWeight: '700' },
});
