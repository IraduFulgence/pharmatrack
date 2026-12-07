import { Inject, Injectable, Logger, OnModuleDestroy, Optional } from '@nestjs/common';
import { REDIS_CLIENT, type CacheClient } from './cache-client.js';

/** Medicines, stock, prices and pharmacies that patients browse. */
export const CATALOGUE_CACHE = 'catalogue';

/** Road routes between two points (from OpenRouteService). */
export const DIRECTIONS_CACHE = 'directions';

/** How long cached data may be used. Writes clear it sooner (see InvalidateCatalogueInterceptor). */
export const CACHE_TTL = {
  /** Stock and prices: a minute old at most, and the order itself always checks live stock. */
  catalogue: 60,
  /** Categories rarely change. */
  categories: 60 * 60,
  /** Roads rarely change, and every cached route is one less request against the free quota. */
  directions: 24 * 60 * 60,
} as const;

const versionKey = (namespace: string) => `pt:${namespace}:version`;

/**
 * Cache-aside over Redis.
 *
 * Every key includes its namespace's version number, e.g. `pt:catalogue:v12:medicines:...`.
 * invalidate() bumps the number, so all old entries stop being read at once (Redis has no cheap
 * "delete by prefix") and expire on their own. It also means a slow read that started before a
 * write can only store its result under the old version, where nobody will read it.
 *
 * If Redis is missing or failing, every call simply reads the database.
 */
@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger('Cache');

  constructor(@Optional() @Inject(REDIS_CLIENT) private readonly client: CacheClient | null = null) {}

  private get ready(): boolean {
    return this.client !== null && this.client.status === 'ready';
  }

  /** Return the cached value for `key`, or run `load`, cache its result for `ttlSeconds` and return it. */
  async wrap<T>(namespace: string, key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
    if (!this.ready) return load();
    const client = this.client!;

    let fullKey: string;
    try {
      const version = (await client.get(versionKey(namespace))) ?? '0';
      fullKey = `pt:${namespace}:v${version}:${key}`;
      const cached = await client.get(fullKey);
      if (cached !== null) {
        this.logger.debug(`HIT  ${fullKey}`);
        return JSON.parse(cached) as T;
      }
    } catch (err) {
      this.logger.warn(`Cache read failed, reading the database: ${(err as Error).message}`);
      return load();
    }

    this.logger.debug(`MISS ${fullKey}`);
    const value = await load(); // errors (not found, bad input) are thrown, never cached
    // Don't make the patient wait for the write.
    client.set(fullKey, JSON.stringify(value), 'EX', ttlSeconds).catch((err: Error) => {
      this.logger.warn(`Cache write failed: ${err.message}`);
    });
    return value;
  }

  /** Make everything cached in `namespace` stale right away. */
  async invalidate(namespace: string): Promise<void> {
    if (!this.ready) return; // entries still expire with their TTL
    try {
      await this.client!.incr(versionKey(namespace));
    } catch (err) {
      this.logger.warn(`Cache invalidation failed (entries expire with their TTL): ${(err as Error).message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.quit().catch(() => undefined);
  }
}
