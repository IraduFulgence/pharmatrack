var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './database/database.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AdminModule } from './admin/admin.module.js';
import { InventoryModule } from './inventory/inventory.module.js';
import { SalesModule } from './sales/sales.module.js';
import { SalesOfficerModule } from './sales-officer/sales-officer.module.js';
import { PatientsModule } from './patients/patients.module.js';
import { PharmacyMessagingModule } from './pharmacy-messaging/pharmacy-messaging.module.js';
import { MarketplaceModule } from './marketplace/marketplace.module.js';
import { PharmacyMarketplaceModule } from './pharmacy-marketplace/pharmacy-marketplace.module.js';
import { StaffModule } from './staff/staff.module.js';
import { InsuranceModule } from './insurance/insurance.module.js';
import { ProfileModule } from './profile/profile.module.js';
import { FamilyModule } from './family/family.module.js';
import { MedicineCatalogueModule } from './medicine-catalogue/medicine-catalogue.module.js';
import { RedisCacheModule } from './cache/cache.module.js';
import { DirectionsModule } from './directions/directions.module.js';
import { PublicCatalogueModule } from './public-catalogue/public-catalogue.module.js';
let AppModule = class AppModule {
};
AppModule = __decorate([
    Module({
        imports: [
            DatabaseModule,
            RedisCacheModule,
            AuthModule,
            AdminModule,
            InventoryModule,
            SalesModule,
            SalesOfficerModule,
            PatientsModule,
            PharmacyMessagingModule,
            MarketplaceModule,
            PharmacyMarketplaceModule,
            ProfileModule,
            StaffModule,
            InsuranceModule,
            FamilyModule,
            MedicineCatalogueModule,
            DirectionsModule,
            PublicCatalogueModule,
        ],
        controllers: [AppController],
        providers: [AppService],
    })
], AppModule);
export { AppModule };
//# sourceMappingURL=app.module.js.map