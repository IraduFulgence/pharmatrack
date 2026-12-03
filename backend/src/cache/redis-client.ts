import { Logger, type Provider } from '@nestjs/common';
import { Redis } from 'ioredis';
import { REDIS_CLIENT, type CacheClient } from './cache-client.js';

/**
 * Connects to REDIS_URL (redis:// or rediss:// for TLS). Without REDIS_URL the app
 * still works: caching is simply off and every request reads the database.
 */
export const redisClientProvider: Provider = {
  provide: REDIS_CLIENT,
  useFactory: (): CacheClient | null => {
    const logger = new Logger('Cache');
    const url = process.env.REDIS_URL;
    if (!url) {
      logger.warn('REDIS_URL is not set, so caching is off (every request reads the database).');
      return null;
    }

    const client = new Redis(url, {
      // Fail fast rather than queue commands: if Redis is slow or down we read the database.
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      commandTimeout: 250,
      connectTimeout: 5000,
      // Keep trying to reconnect in the background, at most every 10 s.
      retryStrategy: (attempt) => Math.min(attempt * 1000, 10_000),
    });

    let lastWarning = 0;
    client.on('ready', () => logger.log('Connected to Redis.'));
    client.on('error', (err: Error) => {
      // Reconnect attempts can fail many times a minute; log at most once a minute.
      if (Date.now() - lastWarning > 60_000) {
        lastWarning = Date.now();
        logger.warn(`Redis unavailable, reading the database instead: ${err.message}`);
      }
    });
    return client;
  },
};
