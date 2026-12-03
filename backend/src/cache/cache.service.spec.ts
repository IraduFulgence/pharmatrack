import { describe, it, expect, beforeEach, vi } from 'vitest';
import { lastValueFrom, of, throwError } from 'rxjs';
import { CacheService, CATALOGUE_CACHE } from './cache.service.js';
import { InvalidateCatalogueInterceptor } from './invalidate-catalogue.interceptor.js';
import type { CacheClient } from './cache-client.js';

/** An in-memory stand-in for Redis with the same few commands. */
class FakeRedis implements CacheClient {
  status = 'ready';
  store = new Map<string, string>();
  ttls = new Map<string, number>();
  failing = false;

  private check() {
    if (this.failing) return Promise.reject(new Error('Command timed out'));
    return Promise.resolve();
  }
  async get(key: string) {
    await this.check();
    return this.store.get(key) ?? null;
  }
  async set(key: string, value: string, _mode: 'EX', seconds: number) {
    await this.check();
    this.store.set(key, value);
    this.ttls.set(key, seconds);
    return 'OK';
  }
  async incr(key: string) {
    await this.check();
    const next = Number(this.store.get(key) ?? 0) + 1;
    this.store.set(key, String(next));
    return next;
  }
  async quit() {
    return 'OK';
  }
}

const flush = () => new Promise((r) => setTimeout(r, 0)); // let the background write finish

describe('CacheService', () => {
  let redis: FakeRedis;
  let cache: CacheService;
  let load: ReturnType<typeof vi.fn<() => Promise<unknown>>>;

  beforeEach(() => {
    redis = new FakeRedis();
    cache = new CacheService(redis);
    load = vi.fn<() => Promise<unknown>>().mockResolvedValue({ data: [{ medicine_id: 1, medicine_name: 'Paracetamol' }] });
  });

  it('reads the database once, then serves the cached copy', async () => {
    const first = await cache.wrap(CATALOGUE_CACHE, 'medicines:20:0:', 60, load);
    await flush();
    const second = await cache.wrap(CATALOGUE_CACHE, 'medicines:20:0:', 60, load);

    expect(load).toHaveBeenCalledTimes(1);
    expect(second).toEqual(first);
    expect(redis.ttls.get('pt:catalogue:v0:medicines:20:0:')).toBe(60);
  });

  it('keeps different keys apart', async () => {
    await cache.wrap(CATALOGUE_CACHE, 'medicine:1', 60, load);
    await flush();
    await cache.wrap(CATALOGUE_CACHE, 'medicine:2', 60, load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('invalidate() makes the next read go to the database', async () => {
    await cache.wrap(CATALOGUE_CACHE, 'medicine:1', 60, load);
    await flush();
    await cache.invalidate(CATALOGUE_CACHE);
    await cache.wrap(CATALOGUE_CACHE, 'medicine:1', 60, load);

    expect(load).toHaveBeenCalledTimes(2);
    await flush();
    // The fresh copy is stored under the new version; the old entry is simply never read again.
    expect(redis.store.has('pt:catalogue:v1:medicine:1')).toBe(true);
    expect(redis.store.has('pt:catalogue:v0:medicine:1')).toBe(true);
  });

  it('does not cache errors such as "medicine not found"', async () => {
    load.mockRejectedValueOnce(new Error('Medicine not found.'));
    await expect(cache.wrap(CATALOGUE_CACHE, 'medicine:9', 60, load)).rejects.toThrow('not found');
    await flush();
    expect([...redis.store.keys()].filter((k) => k.includes('medicine:9'))).toEqual([]);
  });

  it('falls back to the database when Redis fails or is not connected', async () => {
    redis.failing = true;
    expect(await cache.wrap(CATALOGUE_CACHE, 'k', 60, load)).toEqual(await load());
    await expect(cache.invalidate(CATALOGUE_CACHE)).resolves.toBeUndefined();

    redis.failing = false;
    redis.status = 'reconnecting';
    await cache.wrap(CATALOGUE_CACHE, 'k', 60, load);
    expect(redis.store.size).toBe(0);
  });

  it('works with no Redis configured', async () => {
    const off = new CacheService(null);
    await off.wrap(CATALOGUE_CACHE, 'k', 60, load);
    await off.wrap(CATALOGUE_CACHE, 'k', 60, load);
    await off.invalidate(CATALOGUE_CACHE);
    expect(load).toHaveBeenCalledTimes(2); // both reads went to the database
  });
});

describe('InvalidateCatalogueInterceptor', () => {
  const contextFor = (method: string) =>
    ({ switchToHttp: () => ({ getRequest: () => ({ method }) }) }) as any;

  let cache: { invalidate: ReturnType<typeof vi.fn> };
  let interceptor: InvalidateCatalogueInterceptor;

  beforeEach(() => {
    cache = { invalidate: vi.fn().mockResolvedValue(undefined) };
    interceptor = new InvalidateCatalogueInterceptor(cache as any);
  });

  it('clears the catalogue after a successful write, and passes the response through', async () => {
    const body = { success: true };
    const out = await lastValueFrom(interceptor.intercept(contextFor('POST'), { handle: () => of(body) }));
    expect(out).toBe(body);
    expect(cache.invalidate).toHaveBeenCalledWith(CATALOGUE_CACHE);
  });

  it('leaves the cache alone for reads and failed writes', async () => {
    await lastValueFrom(interceptor.intercept(contextFor('GET'), { handle: () => of({}) }));
    await expect(
      lastValueFrom(interceptor.intercept(contextFor('PATCH'), { handle: () => throwError(() => new Error('Out of stock')) })),
    ).rejects.toThrow('Out of stock');
    expect(cache.invalidate).not.toHaveBeenCalled();
  });
});
