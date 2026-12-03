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
import { Controller, Get, Patch, Param, Query, Body, UseGuards, ParseIntPipe, HttpCode, HttpStatus, NotFoundException, Res, UseInterceptors, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiQuery, } from '@nestjs/swagger';
import { PharmacyMarketplaceService } from './pharmacy-marketplace.service.js';
import { UploadService } from '../upload/upload.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { InvalidateCatalogueInterceptor } from '../cache/invalidate-catalogue.interceptor.js';
const pharmacyIdOf = (user) => Number(user.pharmacyId || user.sub);
const ORDER_ROLES = ['PHARMACY', 'PHARMACY_ADMIN', 'SALES_OFFICER', 'PHARMACIST'];
let PharmacyMarketplaceController = class PharmacyMarketplaceController {
    marketplaceService;
    uploadService;
    constructor(marketplaceService, uploadService) {
        this.marketplaceService = marketplaceService;
        this.uploadService = uploadService;
    }
    async getOrders(user, status) {
        return this.marketplaceService.getOrders(pharmacyIdOf(user), status);
    }
    async getOrder(user, orderId) {
        return this.marketplaceService.getOrder(pharmacyIdOf(user), orderId);
    }
    async getOrderPrescriptionImage(user, orderId, res) {
        const stored = await this.marketplaceService.getOrderPrescriptionImagePath(pharmacyIdOf(user), orderId);
        const absolutePath = this.uploadService.resolveStoredFile(stored, 'prescriptions');
        if (!absolutePath) {
            throw new NotFoundException('No prescription photo was attached to this order.');
        }
        res.setHeader('Cache-Control', 'private, no-store');
        res.sendFile(absolutePath);
    }
    async acceptOrder(user, orderId) {
        return this.marketplaceService.acceptOrder(pharmacyIdOf(user), orderId);
    }
    async rejectOrder(user, orderId, body) {
        return this.marketplaceService.rejectOrder(pharmacyIdOf(user), orderId, body);
    }
    async updateOrderStatus(user, orderId, body) {
        return this.marketplaceService.updateOrderStatus(pharmacyIdOf(user), orderId, body);
    }
    async confirmOrderStock(user, orderId) {
        return this.marketplaceService.confirmOrderStock(pharmacyIdOf(user), orderId);
    }
    async getMedicines(user) {
        return this.marketplaceService.getMedicines(pharmacyIdOf(user));
    }
    async updateAvailability(user, medicineId, body) {
        return this.marketplaceService.updateAvailability(pharmacyIdOf(user), medicineId, body);
    }
    async getMedicinePrice(user, medicineId) {
        return this.marketplaceService.getMedicinePrice(pharmacyIdOf(user), medicineId);
    }
    async updateMedicinePrice(user, medicineId, body) {
        return this.marketplaceService.updateMedicinePrice(pharmacyIdOf(user), medicineId, body);
    }
};
__decorate([
    Get('orders'),
    Roles(...ORDER_ROLES),
    ApiOperation({
        summary: 'Get orders received by the authenticated pharmacy',
    }),
    ApiQuery({ name: 'status', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], PharmacyMarketplaceController.prototype, "getOrders", null);
__decorate([
    Get('orders/:orderId'),
    Roles(...ORDER_ROLES),
    ApiOperation({ summary: 'Get details of a pharmacy order' }),
    ApiParam({ name: 'orderId', type: Number }),
    __param(0, CurrentUser()),
    __param(1, Param('orderId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], PharmacyMarketplaceController.prototype, "getOrder", null);
__decorate([
    Get('orders/:orderId/prescription-image'),
    Roles(...ORDER_ROLES),
    ApiOperation({ summary: 'View the prescription photo the patient attached to an order' }),
    __param(0, CurrentUser()),
    __param(1, Param('orderId', ParseIntPipe)),
    __param(2, Res()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Object]),
    __metadata("design:returntype", Promise)
], PharmacyMarketplaceController.prototype, "getOrderPrescriptionImage", null);
__decorate([
    Patch('orders/:orderId/accept'),
    Roles(...ORDER_ROLES),
    HttpCode(HttpStatus.OK),
    ApiOperation({ summary: 'Accept a pending patient order' }),
    __param(0, CurrentUser()),
    __param(1, Param('orderId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], PharmacyMarketplaceController.prototype, "acceptOrder", null);
__decorate([
    Patch('orders/:orderId/reject'),
    Roles(...ORDER_ROLES),
    HttpCode(HttpStatus.OK),
    ApiOperation({ summary: 'Reject a pending patient order' }),
    __param(0, CurrentUser()),
    __param(1, Param('orderId', ParseIntPipe)),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Object]),
    __metadata("design:returntype", Promise)
], PharmacyMarketplaceController.prototype, "rejectOrder", null);
__decorate([
    Patch('orders/:orderId/status'),
    Roles(...ORDER_ROLES),
    HttpCode(HttpStatus.OK),
    ApiOperation({ summary: 'Update order fulfilment status' }),
    __param(0, CurrentUser()),
    __param(1, Param('orderId', ParseIntPipe)),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Object]),
    __metadata("design:returntype", Promise)
], PharmacyMarketplaceController.prototype, "updateOrderStatus", null);
__decorate([
    Patch('orders/:orderId/confirm-stock'),
    Roles(...ORDER_ROLES),
    HttpCode(HttpStatus.OK),
    ApiOperation({ summary: 'Confirm medicine availability for an order' }),
    __param(0, CurrentUser()),
    __param(1, Param('orderId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], PharmacyMarketplaceController.prototype, "confirmOrderStock", null);
__decorate([
    Get('medicines'),
    ApiOperation({
        summary: 'Get medicines available in the authenticated pharmacy',
    }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PharmacyMarketplaceController.prototype, "getMedicines", null);
__decorate([
    Patch('medicines/:medicineId/availability'),
    HttpCode(HttpStatus.OK),
    ApiOperation({ summary: 'Update marketplace medicine availability' }),
    __param(0, CurrentUser()),
    __param(1, Param('medicineId', ParseIntPipe)),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Object]),
    __metadata("design:returntype", Promise)
], PharmacyMarketplaceController.prototype, "updateAvailability", null);
__decorate([
    Get('medicines/:medicineId/price'),
    ApiOperation({ summary: 'Get a medicine price at this pharmacy' }),
    __param(0, CurrentUser()),
    __param(1, Param('medicineId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], PharmacyMarketplaceController.prototype, "getMedicinePrice", null);
__decorate([
    Patch('medicines/:medicineId/price'),
    HttpCode(HttpStatus.OK),
    ApiOperation({ summary: 'Update a medicine marketplace price' }),
    __param(0, CurrentUser()),
    __param(1, Param('medicineId', ParseIntPipe)),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Object]),
    __metadata("design:returntype", Promise)
], PharmacyMarketplaceController.prototype, "updateMedicinePrice", null);
PharmacyMarketplaceController = __decorate([
    ApiTags('Pharmacy Marketplace'),
    ApiBearerAuth(),
    UseInterceptors(InvalidateCatalogueInterceptor),
    Controller('api/pharmacy/marketplace'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY'),
    __metadata("design:paramtypes", [PharmacyMarketplaceService,
        UploadService])
], PharmacyMarketplaceController);
export { PharmacyMarketplaceController };
//# sourceMappingURL=pharmacy-marketplace.controller.js.map