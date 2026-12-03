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
import { Controller, Get, NotFoundException, Param, ParseIntPipe, Res, } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { UploadService } from '../upload/upload.service.js';
let MedicineImagePublicController = class MedicineImagePublicController {
    uploadService;
    constructor(uploadService) {
        this.uploadService = uploadService;
    }
    async getImage(medicineId, res) {
        const stored = await this.uploadService.getMedicineImagePath(medicineId);
        const absolutePath = this.uploadService.resolveStoredFile(stored, 'medicine-images');
        if (!absolutePath) {
            throw new NotFoundException('This medicine has no photo.');
        }
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.sendFile(absolutePath);
    }
};
__decorate([
    Get(':medicineId/image'),
    ApiOperation({ summary: 'Get a medicine photo' }),
    __param(0, Param('medicineId', ParseIntPipe)),
    __param(1, Res()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], MedicineImagePublicController.prototype, "getImage", null);
MedicineImagePublicController = __decorate([
    ApiTags('Medicine Images'),
    Controller('api/medicines'),
    __metadata("design:paramtypes", [UploadService])
], MedicineImagePublicController);
export { MedicineImagePublicController };
//# sourceMappingURL=medicine-image-public.controller.js.map