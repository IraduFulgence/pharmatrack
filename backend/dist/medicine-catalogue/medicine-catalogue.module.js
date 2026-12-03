var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { MedicineCatalogueController, MedicineCategoriesController } from './medicine-catalogue.controller.js';
import { MedicineCatalogueService } from './medicine-catalogue.service.js';
let MedicineCatalogueModule = class MedicineCatalogueModule {
};
MedicineCatalogueModule = __decorate([
    Module({
        imports: [DatabaseModule, AuthModule],
        controllers: [MedicineCatalogueController, MedicineCategoriesController],
        providers: [MedicineCatalogueService],
        exports: [MedicineCatalogueService],
    })
], MedicineCatalogueModule);
export { MedicineCatalogueModule };
//# sourceMappingURL=medicine-catalogue.module.js.map