/** Injection token for the Redis connection (null when REDIS_URL is not set). */
export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

/**
 * The few Redis commands the cache needs. Keeping it this small means tests can
 * pass a fake, and only redis-client.ts depends on the ioredis package.
 */
export interface CacheClient {
  readonly status: string;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, mode: 'EX', seconds: number): Promise<unknown>;
  incr(key: string): Promise<number>;
  quit(): Promise<unknown>;
}
