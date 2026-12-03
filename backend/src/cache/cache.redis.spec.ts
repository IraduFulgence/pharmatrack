import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { Redis } from 'ioredis';
import { CacheService } from './cache.service.js';
import { redisClientProvider } from './redis-client.js';
import type { CacheClient } from './cache-client.js';

/**
 * Runs against a real Redis, only when REDIS_TEST_URL is set, e.g.
 *   REDIS_TEST_URL=redis://localhost:6379/15 node node_modules/vitest/vitest.mjs run src/cache
 * Use a spare database number (/15): the test deletes the keys it creates.
 */
const url = process.env.REDIS_TEST_URL;
const NS = `test-${process.pid}`;

describe.skipIf(!url)('CacheService with a real Redis', () => {
  let client: CacheClient & Redis;
  let cache: CacheService;

  beforeAll(async () => {
    const saved = process.env.REDIS_URL;
    process.env.REDIS_URL = url;
    client = (redisClientProvider as { useFactory: () => CacheClient }).useFactory() as CacheClient & Redis;
    process.env.REDIS_URL = saved;
    await new Promise<void>((resolve, reject) => {
      client.once('ready', resolve);
      client.once('error', reject);
    });
    cache = new CacheService(client);
  });

  afterAll(async () => {
    const keys = await client.keys(`pt:${NS}:*`);
    if (keys.length) await client.del(...keys);
    await cache.onModuleDestroy();
  });

  it('stores, serves, expires and invalidates entries', async () => {
    const load = vi.fn<() => Promise<unknown>>().mockResolvedValue({ data: [{ medicine_id: 1, price: '30.00' }] });

    const first = await cache.wrap(NS, 'medicine:1', 60, load);
    await new Promise((r) => setTimeout(r, 50)); // background write
    const second = await cache.wrap(NS, 'medicine:1', 60, load);

    expect(second).toEqual(first);
    expect(load).toHaveBeenCalledTimes(1);
    const ttl = await client.ttl(`pt:${NS}:v0:medicine:1`);
    expect(ttl).toBeGreaterThan(50);
    expect(ttl).toBeLessThanOrEqual(60);

    await cache.invalidate(NS);
    expect(await client.get(`pt:${NS}:version`)).toBe('1');
    await cache.wrap(NS, 'medicine:1', 60, load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('is fast enough to be worth it', async () => {
    const load = vi.fn<() => Promise<unknown>>().mockResolvedValue({ rows: Array.from({ length: 40 }, (_, i) => ({ id: i })) });
    await cache.wrap(NS, 'speed', 60, load);
    await new Promise((r) => setTimeout(r, 50));

    const started = performance.now();
    for (let i = 0; i < 100; i++) await cache.wrap(NS, 'speed', 60, load);
    const perHit = (performance.now() - started) / 100;
    console.log(`average cache hit: ${perHit.toFixed(2)} ms`);
    expect(load).toHaveBeenCalledTimes(1);
    expect(perHit).toBeLessThan(20);
  });
});
