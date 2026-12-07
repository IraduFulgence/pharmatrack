import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from '../auth/auth.module.js';
import { DirectionsController } from './directions.controller.js';
import { DirectionsService } from './directions.service.js';

@Module({
  imports: [
    AuthModule,
    // 30 routes a minute per user protects the free OpenRouteService quota.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
  ],
  controllers: [DirectionsController],
  providers: [DirectionsService],
})
export class DirectionsModule {}
