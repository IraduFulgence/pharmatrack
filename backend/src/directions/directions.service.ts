import {
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { CacheService, CACHE_TTL, DIRECTIONS_CACHE } from '../cache/cache.service.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';

export type TravelMode = 'driving' | 'walking';

export interface LatLng {
  latitude: number;
  longitude: number;
}

/**
 * One turn-by-turn step. The maneuver (`type`) happens at the start of the step, then the
 * patient travels `distance_m` along coordinates[start_index..end_index].
 * Types (OpenRouteService): 0 left, 1 right, 2 sharp left, 3 sharp right, 4 slight left,
 * 5 slight right, 6 straight, 7 enter roundabout, 8 exit roundabout, 9 U-turn, 10 arrive,
 * 11 depart, 12 keep left, 13 keep right.
 */
export interface RouteStep {
  type: number;
  /** English text from OpenRouteService; the app builds its own translated text from type and name. */
  instruction: string;
  /** Street name, or '' when the road has no name. */
  name: string;
  distance_m: number;
  duration_s: number;
  start_index: number;
  end_index: number;
  /** Which exit to take, for roundabouts. */
  exit_number?: number;
}

export interface Route {
  mode: TravelMode;
  distance_km: number;
  duration_min: number;
  /** The road path, ready for a map polyline. */
  coordinates: LatLng[];
  steps: RouteStep[];
}

/** OpenRouteService profile names. */
const PROFILE: Record<TravelMode, string> = {
  driving: 'driving-car',
  walking: 'foot-walking',
};

/** ORS error codes meaning "there is no route", not "the service failed". */
const NO_ROUTE_CODES = new Set([2009, 2010]);

const TIMEOUT_MS = 8000;

/**
 * Rounds to 4 decimals (about 11 m) so nearby requests share a cached route.
 * The route is fetched for the rounded points too, so the cache always matches what was asked.
 */
const round = (p: LatLng): LatLng => ({
  latitude: Math.round(p.latitude * 1e4) / 1e4,
  longitude: Math.round(p.longitude * 1e4) / 1e4,
});

/**
 * Road routes from OpenRouteService (OpenStreetMap data) instead of the paid Google Directions API.
 * The API key stays on the server, and routes are cached in Redis for a day.
 */
@Injectable()
export class DirectionsService {
  private readonly logger = new Logger(DirectionsService.name);

  constructor(@Optional() private readonly cache?: CacheService) {}

  async getRoute(from: LatLng, to: LatLng, mode: TravelMode = 'driving'): Promise<ApiResponse> {
    const apiKey = process.env.ORS_API_KEY;
    if (!apiKey) {
      throw new ServiceUnavailableException('Directions are not set up yet.');
    }

    const a = round(from);
    const b = round(to);
    // "v2": routes now include turn-by-turn steps, so ignore any cached before that.
    const key = `v2:${mode}:${a.latitude},${a.longitude}:${b.latitude},${b.longitude}`;
    const load = () => this.fetchRoute(a, b, mode, apiKey);
    const route = this.cache ? await this.cache.wrap(DIRECTIONS_CACHE, key, CACHE_TTL.directions, load) : await load();

    return { success: true, message: 'Route found.', data: route };
  }

  private async fetchRoute(from: LatLng, to: LatLng, mode: TravelMode, apiKey: string): Promise<Route> {
    const baseUrl = process.env.ORS_BASE_URL || 'https://api.openrouteservice.org';

    let res: Response;
    try {
      res = await fetch(`${baseUrl}/v2/directions/${PROFILE[mode]}/geojson`, {
        method: 'POST',
        headers: {
          Authorization: apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/geo+json, application/json',
        },
        body: JSON.stringify({
          // ORS wants [longitude, latitude].
          coordinates: [
            [from.longitude, from.latitude],
            [to.longitude, to.latitude],
          ],
          // How far from a mapped road each point may be (metres). The default 350 m is
          // too tight for some homes and pharmacies outside city centres.
          radiuses: [1000, 1000],
          instructions: true,
          language: 'en',
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      this.logger.warn(`OpenRouteService unreachable: ${(err as Error).message}`);
      throw new ServiceUnavailableException('The route service is not responding. Please try again shortly.');
    }

    if (!res.ok) {
      const body: any = await res.json().catch(() => null);
      const code = Number(body?.error?.code);
      if (res.status === 404 || NO_ROUTE_CODES.has(code)) {
        throw new NotFoundException('No road route was found between these places.');
      }
      // 401/403: bad key, 429: free quota used up. Log the detail, keep the patient message simple.
      this.logger.warn(`OpenRouteService error ${res.status}: ${body?.error?.message ?? 'no details'}`);
      throw new ServiceUnavailableException('Directions are unavailable right now. Please try again later.');
    }

    const geo: any = await res.json();
    const feature = geo?.features?.[0];
    const path: unknown = feature?.geometry?.coordinates;
    if (!Array.isArray(path) || path.length < 2) {
      throw new NotFoundException('No road route was found between these places.');
    }

    const summary = feature.properties?.summary ?? {};
    const lastIndex = path.length - 1;
    const steps: RouteStep[] = (feature.properties?.segments ?? [])
      .flatMap((segment: any) => segment?.steps ?? [])
      .map((s: any) => {
        const [start, end] = Array.isArray(s.way_points) ? s.way_points : [0, 0];
        return {
          type: Number(s.type),
          instruction: String(s.instruction ?? ''),
          name: s.name && s.name !== '-' ? String(s.name) : '',
          distance_m: Math.round(Number(s.distance ?? 0)),
          duration_s: Math.round(Number(s.duration ?? 0)),
          start_index: Math.min(Math.max(Number(start) || 0, 0), lastIndex),
          end_index: Math.min(Math.max(Number(end) || 0, 0), lastIndex),
          ...(s.exit_number ? { exit_number: Number(s.exit_number) } : {}),
        };
      });

    return {
      mode,
      distance_km: Math.round(Number(summary.distance ?? 0) / 100) / 10,
      duration_min: Math.max(1, Math.round(Number(summary.duration ?? 0) / 60)),
      coordinates: (path as [number, number][]).map(([longitude, latitude]) => ({ latitude, longitude })),
      steps,
    };
  }
}
