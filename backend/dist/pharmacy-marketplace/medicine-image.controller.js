var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var _a, _b, _c, _d;
import { Controller, Post, Patch, Param, ParseIntPipe, UploadedFile, UseGuards, UseInterceptors, BadRequestException, } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags, } from '@nestjs/swagger';
import { UploadService } from '../upload/upload.service.js';
import { PharmacyMarketplaceService } from './pharmacy-marketplace.service.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { InvalidateCatalogueInterceptor } from '../cache/invalidate-catalogue.interceptor.js';
let MedicineImageController = class MedicineImageController {
    uploadService;
    marketplaceService;
    constructor(uploadService, marketplaceService) {
        this.uploadService = uploadService;
        this.marketplaceService = marketplaceService;
    }
    async checkAllowed(user, medicineId) {
        if (user.role === 'ADMIN' || user.role === 'SYSTEM_ADMIN')
            return;
        await this.marketplaceService.assertPharmacyStocksMedicine(Number(user.pharmacyId || user.sub), medicineId);
    }
    async uploadMedicineImage(user, medicineId, file) {
        await this.checkAllowed(user, medicineId);
        if (!file) {
            throw new BadRequestException('Please provide an image using the "image" field.');
        }
        const result = await this.uploadService.replaceMedicineImage(medicineId, file);
        return {
            success: true,
            message: 'Medicine image uploaded successfully.',
            data: result,
        };
    }
    async replaceMedicineImage(user, medicineId, file) {
        await this.checkAllowed(user, medicineId);
        if (!file) {
            throw new BadRequestException('Please provide the replacement image using the "image" field.');
        }
        const result = await this.uploadService.replaceMedicineImage(medicineId, file);
        return {
            success: true,
            message: 'Medicine image replaced successfully.',
            data: result,
        };
    }
};
__decorate([
    Post(':medicineId/image'),
    UseInterceptors(FileInterceptor('image', {
        limits: {
            fileSize: 5 * 1024 * 1024,
            files: 1,
        },
    })),
    ApiConsumes('multipart/form-data'),
    ApiOperation({
        summary: 'Upload a medicine photo (system admin, or a pharmacy that stocks it)',
    }),
    __param(0, CurrentUser()),
    __param(1, Param('medicineId', ParseIntPipe)),
    __param(2, UploadedFile()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, typeof (_b = typeof Express !== "undefined" && (_a = Express.Multer) !== void 0 && _a.File) === "function" ? _b : Object]),
    __metadata("design:returntype", Promise)
], MedicineImageController.prototype, "uploadMedicineImage", null);
__decorate([
    Patch(':medicineId/image'),
    UseInterceptors(FileInterceptor('image', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } })),
    ApiConsumes('multipart/form-data'),
    ApiOperation({
        summary: 'Replace a medicine photo (system admin, or a pharmacy that stocks it)',
    }),
    __param(0, CurrentUser()),
    __param(1, Param('medicineId', ParseIntPipe)),
    __param(2, UploadedFile()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, typeof (_d = typeof Express !== "undefined" && (_c = Express.Multer) !== void 0 && _c.File) === "function" ? _d : Object]),
    __metadata("design:returntype", Promise)
], MedicineImageController.prototype, "replaceMedicineImage", null);
MedicineImageController = __decorate([
    ApiTags('Medicine Images (upload)'),
    ApiBearerAuth(),
    UseInterceptors(InvalidateCatalogueInterceptor),
    Controller('api/pharmacy/marketplace/medicines'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('ADMIN', 'SYSTEM_ADMIN', 'PHARMACY', 'PHARMACY_ADMIN'),
    __metadata("design:paramtypes", [UploadService,
        PharmacyMarketplaceService])
], MedicineImageController);
export { MedicineImageController };
//# sourceMappingURL=medicine-image.controller.js.map