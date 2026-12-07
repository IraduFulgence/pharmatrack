import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { MarketplaceModule } from '../marketplace/marketplace.module.js';
import { PublicCatalogueController } from './public-catalogue.controller.js';

@Module({
  imports: [
    MarketplaceModule,
    // 60 requests a minute per visitor: plenty for browsing, too few to copy the catalogue quickly.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]),
  ],
  controllers: [PublicCatalogueController],
})
export class PublicCatalogueModule {}
