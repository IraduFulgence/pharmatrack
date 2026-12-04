import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { DirectionsService } from './directions.service.js';
import { RouteQueryDto } from './dto/route-query.dto.js';
import { CacheService } from '../cache/cache.service.js';

const KIGALI = { latitude: -1.944123, longitude: 30.061937 };
const PHARMACY = { latitude: -1.95361, longitude: 30.06052 };

const orsRoute = {
  type: 'FeatureCollection',
  features: [
    {
      geometry: { type: 'LineString', coordinates: [[30.0619, -1.9441], [30.0612, -1.949], [30.0605, -1.9536]] },
      properties: {
        summary: { distance: 1534.2, duration: 245.7 },
        segments: [
          {
            steps: [
              { type: 11, instruction: 'Head south on KN 3 Rd', name: 'KN 3 Rd', distance: 600.4, duration: 90.1, way_points: [0, 1] },
              { type: 0, instruction: 'Turn left', name: '-', distance: 933.8, duration: 155.6, way_points: [1, 2] },
              { type: 7, instruction: 'Enter the roundabout and take the 2nd exit', name: '', distance: 0, duration: 0, way_points: [2, 2], exit_number: 2 },
              { type: 10, instruction: 'Arrive at your destination', name: '-', distance: 0, duration: 0, way_points: [2, 9] },
            ],
          },
        ],
      },
    },
  ],
};

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('DirectionsService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let service: DirectionsService;

  beforeEach(() => {
    process.env.ORS_API_KEY = 'test-key';
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    service = new DirectionsService();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.ORS_API_KEY;
  });

  it('asks OpenRouteService for the route and returns it ready for a map', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, orsRoute));

    const res: any = await service.getRoute(KIGALI, PHARMACY, 'driving');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.openrouteservice.org/v2/directions/driving-car/geojson');
    expect(init.headers.Authorization).toBe('test-key');
    // Rounded to 4 decimals, and in ORS's [longitude, latitude] order.
    expect(JSON.parse(init.body).coordinates).toEqual([[30.0619, -1.9441], [30.0605, -1.9536]]);

    expect(res.data).toEqual({
      mode: 'driving',
      distance_km: 1.5,
      duration_min: 4,
      coordinates: [
        { latitude: -1.9441, longitude: 30.0619 },
        { latitude: -1.949, longitude: 30.0612 },
        { latitude: -1.9536, longitude: 30.0605 },
      ],
      steps: [
        { type: 11, instruction: 'Head south on KN 3 Rd', name: 'KN 3 Rd', distance_m: 600, duration_s: 90, start_index: 0, end_index: 1 },
        // ORS writes "-" for unnamed roads.
        { type: 0, instruction: 'Turn left', name: '', distance_m: 934, duration_s: 156, start_index: 1, end_index: 2 },
        { type: 7, instruction: 'Enter the roundabout and take the 2nd exit', name: '', distance_m: 0, duration_s: 0, start_index: 2, end_index: 2, exit_number: 2 },
        // Indexes past the end of the path are clamped.
        { type: 10, instruction: 'Arrive at your destination', name: '', distance_m: 0, duration_s: 0, start_index: 2, end_index: 2 },
      ],
    });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ instructions: true, language: 'en' });
  });

  it('uses the walking profile when asked', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, orsRoute));
    await service.getRoute(KIGALI, PHARMACY, 'walking');
    expect(fetchMock.mock.calls[0][0]).toContain('/foot-walking/');
  });

  it('says so clearly when there is no road route', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(404, { error: { code: 2010, message: 'Could not find routable point within a radius of 1000.0 meters' } }),
    );
    await expect(service.getRoute(KIGALI, PHARMACY)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('reports the service as unavailable on quota, key or network problems', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(429, { error: 'Rate limit exceeded' }));
    await expect(service.getRoute(KIGALI, PHARMACY)).rejects.toBeInstanceOf(ServiceUnavailableException);

    fetchMock.mockRejectedValueOnce(new Error('The operation was aborted due to timeout'));
    await expect(service.getRoute(KIGALI, PHARMACY)).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('is off without an API key', async () => {
    delete process.env.ORS_API_KEY;
    await expect(service.getRoute(KIGALI, PHARMACY)).rejects.toThrow('not set up');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('caches routes per mode and rounded points', async () => {
    const cache = { wrap: vi.fn((_ns: string, _key: string, _ttl: number, load: () => Promise<unknown>) => load()) };
    service = new DirectionsService(cache as unknown as CacheService);
    fetchMock.mockResolvedValueOnce(jsonResponse(200, orsRoute));

    await service.getRoute(KIGALI, PHARMACY, 'driving');

    expect(cache.wrap).toHaveBeenCalledWith('directions', 'v2:driving:-1.9441,30.0619:-1.9536,30.0605', 86400, expect.any(Function));
  });
});

describe('RouteQueryDto', () => {
  const check = (q: Record<string, string>) => validate(plainToInstance(RouteQueryDto, q));

  it('accepts query-string coordinates', async () => {
    expect(await check({ fromLat: '-1.94', fromLng: '30.06', toLat: '-1.95', toLng: '30.07', mode: 'walking' })).toHaveLength(0);
  });

  it('rejects impossible coordinates and unknown modes', async () => {
    expect((await check({ fromLat: '95', fromLng: '30.06', toLat: '-1.95', toLng: '30.07' })).length).toBeGreaterThan(0);
    expect((await check({ fromLat: '-1.94', fromLng: 'abc', toLat: '-1.95', toLng: '30.07' })).length).toBeGreaterThan(0);
    expect((await check({ fromLat: '-1.94', fromLng: '30.06', toLat: '-1.95', toLng: '30.07', mode: 'flying' })).length).toBeGreaterThan(0);
  });
});
