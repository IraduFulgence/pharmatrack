var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { UploadModule } from '../upload/upload.module.js';
import { PharmacyMarketplaceController } from './pharmacy-marketplace.controller.js';
import { PharmacyMarketplaceService } from './pharmacy-marketplace.service.js';
import { MedicineImageController } from './medicine-image.controller.js';
import { MedicineImagePublicController } from './medicine-image-public.controller.js';
let PharmacyMarketplaceModule = class PharmacyMarketplaceModule {
};
PharmacyMarketplaceModule = __decorate([
    Module({
        imports: [
            DatabaseModule,
            AuthModule,
            UploadModule,
        ],
        controllers: [
            PharmacyMarketplaceController,
            MedicineImageController,
            MedicineImagePublicController,
        ],
        providers: [
            PharmacyMarketplaceService,
        ],
        exports: [
            PharmacyMarketplaceService,
        ],
    })
], PharmacyMarketplaceModule);
export { PharmacyMarketplaceModule };
//# sourceMappingURL=pharmacy-marketplace.module.js.map