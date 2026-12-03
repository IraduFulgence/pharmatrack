import { Global, Module } from '@nestjs/common';
import { redisClientProvider } from './redis-client.js';
import { CacheService } from './cache.service.js';

/** One Redis connection for the whole app; CacheService can be injected anywhere. */
@Global()
@Module({
  providers: [redisClientProvider, CacheService],
  exports: [CacheService],
})
export class RedisCacheModule {}
