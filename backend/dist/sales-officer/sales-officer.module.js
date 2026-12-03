var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { SalesOfficerController } from './sales-officer.controller.js';
import { SalesOfficerService } from './sales-officer.service.js';
import { DatabaseModule } from '../database/database.module.js';
import { AuthModule } from '../auth/auth.module.js';
let SalesOfficerModule = class SalesOfficerModule {
};
SalesOfficerModule = __decorate([
    Module({
        imports: [DatabaseModule, AuthModule],
        controllers: [SalesOfficerController],
        providers: [SalesOfficerService],
        exports: [SalesOfficerService],
    })
], SalesOfficerModule);
export { SalesOfficerModule };
//# sourceMappingURL=sales-officer.module.js.map