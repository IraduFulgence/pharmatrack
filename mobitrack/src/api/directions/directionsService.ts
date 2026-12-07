import { ApiRequest } from '../config';

// Road routes come from our backend, which asks OpenRouteService (OpenStreetMap data).
// No map API key is needed in the app.

export interface RoutePoint {
  latitude: number;
  longitude: number;
}

/**
 * One turn-by-turn step: the maneuver (`type`) happens at the start of the step, then the
 * patient travels along coordinates[start_index..end_index].
 */
export interface RouteStep {
  type: number;
  instruction: string;
  name: string;
  distance_m: number;
  duration_s: number;
  start_index: number;
  end_index: number;
  exit_number?: number;
}

export type TravelMode = 'driving' | 'walking';

export interface Route {
  mode: TravelMode;
  distance_km: number;
  duration_min: number;
  coordinates: RoutePoint[];
  steps: RouteStep[];
}

export const directionsService = {
  getRoute: async (from: RoutePoint, to: RoutePoint, mode: TravelMode = 'driving'): Promise<Route> => {
    const query = [
      `fromLat=${from.latitude}`,
      `fromLng=${from.longitude}`,
      `toLat=${to.latitude}`,
      `toLng=${to.longitude}`,
      `mode=${mode}`,
    ].join('&');
    const res = await ApiRequest(`/directions?${query}`);
    return { ...res.data, steps: res.data?.steps ?? [] };
  },
};
