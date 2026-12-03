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
var _a, _b;
import { Body, Controller, Get, Query, Param, ParseIntPipe, Post, Patch, Delete, UseGuards, UseInterceptors, UploadedFile, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiParam, } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes } from '@nestjs/swagger';
import { MarketplaceService } from './marketplace.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { InvalidateCatalogueInterceptor } from '../cache/invalidate-catalogue.interceptor.js';
let MarketplaceController = class MarketplaceController {
    marketplaceService;
    constructor(marketplaceService) {
        this.marketplaceService = marketplaceService;
    }
    async getMedicines(q, limit, offset) {
        return this.marketplaceService.getMedicines(q, limit, offset);
    }
    async lookupPrescription(user, reference) {
        return this.marketplaceService.lookupPrescription(Number(user.sub), reference);
    }
    async searchMedicines(name) {
        return this.marketplaceService.searchMedicines(name);
    }
    async getMedicinePharmacies(medicineId) {
        return this.marketplaceService.getMedicinePharmacies(medicineId);
    }
    async getMedicineDetails(medicineId) {
        return this.marketplaceService.getMedicineDetails(medicineId);
    }
    async getNearbyPharmacies(latitude, longitude, medicineId) {
        return this.marketplaceService.getNearbyPharmacies(latitude, longitude, medicineId);
    }
    async getPharmacyMedicines(pharmacyId) {
        return this.marketplaceService.getPharmacyMedicines(pharmacyId);
    }
    async addCartItem(user, body) {
        return this.marketplaceService.addCartItem(Number(user.sub), body);
    }
    async getCart(user) {
        return this.marketplaceService.getCart(Number(user.sub));
    }
    async updateCartItem(user, itemId, body) {
        return this.marketplaceService.updateCartItem(Number(user.sub), itemId, body.quantity);
    }
    async removeCartItem(user, itemId) {
        return this.marketplaceService.removeCartItem(Number(user.sub), itemId);
    }
    async createOrder(user, body, prescription) {
        return this.marketplaceService.createOrder(Number(user.sub), body, prescription, user.actedBy ? Number(user.actedBy) : undefined);
    }
    async getPatientOrders(user) {
        return this.marketplaceService.getPatientOrders(Number(user.sub));
    }
    async getPatientOrder(user, orderId) {
        return this.marketplaceService.getPatientOrder(Number(user.sub), orderId);
    }
    async cancelPatientOrder(user, orderId) {
        return this.marketplaceService.cancelPatientOrder(Number(user.sub), orderId);
    }
};
__decorate([
    Get('medicines'),
    ApiOperation({ summary: 'Browse the medicine catalogue' }),
    ApiQuery({ name: 'q', required: false }),
    ApiQuery({ name: 'limit', required: false }),
    ApiQuery({ name: 'offset', required: false }),
    __param(0, Query('q')),
    __param(1, Query('limit')),
    __param(2, Query('offset')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "getMedicines", null);
__decorate([
    Get('prescriptions/lookup'),
    ApiOperation({
        summary: 'Find one of your prescriptions by its number or SMS code, with the medicines on it',
        description: 'Family heads and spouses also find prescriptions written for members of their family.',
    }),
    ApiQuery({ name: 'reference', required: true, description: 'Prescription number or SMS code' }),
    __param(0, CurrentUser()),
    __param(1, Query('reference')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "lookupPrescription", null);
__decorate([
    Get('medicines/search'),
    ApiOperation({
        summary: 'Search medicines and view pharmacy availability and prices',
    }),
    ApiQuery({
        name: 'name',
        required: true,
        description: 'Medicine name, generic name, or brand name',
    }),
    __param(0, Query('name')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "searchMedicines", null);
__decorate([
    Get('medicines/:medicineId/pharmacies'),
    ApiOperation({
        summary: 'Compare pharmacies offering a specific medicine',
    }),
    ApiParam({ name: 'medicineId', description: 'Medicine ID' }),
    __param(0, Param('medicineId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "getMedicinePharmacies", null);
__decorate([
    Get('medicines/:medicineId'),
    ApiOperation({ summary: 'View medicine details' }),
    ApiParam({ name: 'medicineId', description: 'Medicine ID' }),
    __param(0, Param('medicineId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "getMedicineDetails", null);
__decorate([
    Get('pharmacies/nearby'),
    ApiOperation({ summary: 'Find nearby approved pharmacies' }),
    ApiQuery({ name: 'latitude', required: true }),
    ApiQuery({ name: 'longitude', required: true }),
    ApiQuery({ name: 'medicineId', required: false }),
    __param(0, Query('latitude')),
    __param(1, Query('longitude')),
    __param(2, Query('medicineId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "getNearbyPharmacies", null);
__decorate([
    Get('pharmacies/:pharmacyId/medicines'),
    ApiOperation({
        summary: 'Browse medicines available at a pharmacy',
    }),
    ApiParam({ name: 'pharmacyId', description: 'Pharmacy ID' }),
    __param(0, Param('pharmacyId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "getPharmacyMedicines", null);
__decorate([
    Post('cart/items'),
    ApiOperation({ summary: 'Add a medicine to the patient cart' }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "addCartItem", null);
__decorate([
    Get('cart'),
    ApiOperation({ summary: 'View the current patient cart' }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "getCart", null);
__decorate([
    Patch('cart/items/:itemId'),
    ApiOperation({ summary: 'Update a cart item quantity' }),
    ApiParam({ name: 'itemId', description: 'Cart item ID' }),
    __param(0, CurrentUser()),
    __param(1, Param('itemId', ParseIntPipe)),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Object]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "updateCartItem", null);
__decorate([
    Delete('cart/items/:itemId'),
    ApiOperation({ summary: 'Remove a medicine from the patient cart' }),
    ApiParam({ name: 'itemId', description: 'Cart item ID' }),
    __param(0, CurrentUser()),
    __param(1, Param('itemId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "removeCartItem", null);
__decorate([
    Post('orders'),
    ApiOperation({
        summary: 'Place an order from the current cart',
        description: 'JSON, or multipart/form-data with an optional "prescription" photo (JPEG/PNG/WebP, max 5 MB). ' +
            'Orders with prescription-only medicine need prescriptionReference or the photo. ' +
            'Family heads and spouses can send forPatientId to order for a member of their family.',
    }),
    ApiConsumes('application/json', 'multipart/form-data'),
    UseInterceptors(FileInterceptor('prescription', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }), InvalidateCatalogueInterceptor),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __param(2, UploadedFile()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, typeof (_b = typeof Express !== "undefined" && (_a = Express.Multer) !== void 0 && _a.File) === "function" ? _b : Object]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "createOrder", null);
__decorate([
    Get('orders'),
    ApiOperation({ summary: 'View patient order history' }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "getPatientOrders", null);
__decorate([
    Get('orders/:orderId'),
    ApiOperation({ summary: 'View a specific patient order' }),
    ApiParam({ name: 'orderId', description: 'Marketplace order ID' }),
    __param(0, CurrentUser()),
    __param(1, Param('orderId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "getPatientOrder", null);
__decorate([
    Patch('orders/:orderId/cancel'),
    ApiOperation({ summary: 'Cancel an eligible patient order' }),
    ApiParam({ name: 'orderId', description: 'Marketplace order ID' }),
    UseInterceptors(InvalidateCatalogueInterceptor),
    __param(0, CurrentUser()),
    __param(1, Param('orderId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], MarketplaceController.prototype, "cancelPatientOrder", null);
MarketplaceController = __decorate([
    ApiTags('Medicine Marketplace'),
    ApiBearerAuth(),
    Controller('api/marketplace'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PATIENT'),
    __metadata("design:paramtypes", [MarketplaceService])
], MarketplaceController);
export { MarketplaceController };
//# sourceMappingURL=marketplace.controller.js.map