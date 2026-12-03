import { Logger } from '@nestjs/common';
import { Redis } from 'ioredis';
import { REDIS_CLIENT } from './cache-client.js';
export const redisClientProvider = {
    provide: REDIS_CLIENT,
    useFactory: () => {
        const logger = new Logger('Cache');
        const url = process.env.REDIS_URL;
        if (!url) {
            logger.warn('REDIS_URL is not set, so caching is off (every request reads the database).');
            return null;
        }
        const client = new Redis(url, {
            enableOfflineQueue: false,
            maxRetriesPerRequest: 1,
            commandTimeout: 250,
            connectTimeout: 5000,
            retryStrategy: (attempt) => Math.min(attempt * 1000, 10_000),
        });
        let lastWarning = 0;
        client.on('ready', () => logger.log('Connected to Redis.'));
        client.on('error', (err) => {
            if (Date.now() - lastWarning > 60_000) {
                lastWarning = Date.now();
                logger.warn(`Redis unavailable, reading the database instead: ${err.message}`);
            }
        });
        return client;
    },
};
//# sourceMappingURL=redis-client.js.map