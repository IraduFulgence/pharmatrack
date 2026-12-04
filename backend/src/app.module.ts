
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
<<<<<<< HEAD
=======
import { StaffModule } from './staff/staff.module.js';
import { InsuranceModule } from './insurance/insurance.module.js';
import { ProfileModule } from './profile/profile.module.js';


>>>>>>> a94ddaf86f4731b53b8a7bae56500e4ea407144b

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    AdminModule,
    InventoryModule,
    SalesModule,
    SalesOfficerModule,
    PatientsModule,
    PharmacyMessagingModule,
    MarketplaceModule,
    PharmacyMarketplaceModule,
<<<<<<< HEAD
=======
  ],
    ProfileModule,
    StaffModule,
    InsuranceModule,
>>>>>>> a94ddaf86f4731b53b8a7bae56500e4ea407144b
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
