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
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse as SwaggerResponse, } from '@nestjs/swagger';
import { Controller, Get, Param, Post, Body, Patch, UseGuards, ParseIntPipe, ForbiddenException, } from '@nestjs/common';
import { InsuranceService } from './insurance.service.js';
import { CreatePharmacyInsuranceDto } from './dto/create-pharmacy-insurance.dto.js';
import { UpdatePharmacyInsuranceDto } from './dto/update-pharmacy-insurance.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
let InsuranceController = class InsuranceController {
    insuranceService;
    constructor(insuranceService) {
        this.insuranceService = insuranceService;
    }
    resolvePharmacyId(user, requested) {
        if (user.role === 'ADMIN' || user.role === 'SYSTEM_ADMIN') {
            return requested;
        }
        const own = Number(user.pharmacyId || user.sub);
        if (requested !== own) {
            throw new ForbiddenException('You can only manage insurances for your own pharmacy.');
        }
        return own;
    }
    checkPharmacyAccess(user, pharmacyId) {
        const isAdmin = user.role === 'ADMIN' || user.role === 'SYSTEM_ADMIN';
        const userPharmacyId = Number(user.pharmacyId || user.sub);
        if (!isAdmin && userPharmacyId !== Number(pharmacyId)) {
            throw new ForbiddenException('Access denied. You cannot manage insurance configurations for another pharmacy.');
        }
    }
    async getAll(user, pharmacyId) {
        return this.insuranceService.getInsurances(this.resolvePharmacyId(user, pharmacyId));
    }
    async getAvailable(user, pharmacyId) {
        return this.insuranceService.getAvailableProviders(this.resolvePharmacyId(user, pharmacyId));
    }
    async create(user, pharmacyId, dto) {
        return this.insuranceService.createInsurance(this.resolvePharmacyId(user, pharmacyId), dto);
    }
    async updateStatus(user, pharmacyId, id, dto) {
        return this.insuranceService.updateInsurance(this.resolvePharmacyId(user, pharmacyId), id, dto);
    }
};
__decorate([
    Get(),
    ApiOperation({ summary: 'Retrieves all insurance configurations for the given pharmacy' }),
    SwaggerResponse({ status: 200, description: 'Insurance Configurations' }),
    __param(0, CurrentUser()),
    __param(1, Param('pharmacyId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], InsuranceController.prototype, "getAll", null);
__decorate([
    Get('available'),
    ApiOperation({ summary: 'Lists insurers the pharmacy can add' }),
    __param(0, CurrentUser()),
    __param(1, Param('pharmacyId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], InsuranceController.prototype, "getAvailable", null);
__decorate([
    Post(),
    ApiOperation({ summary: 'Creates a new pharmacy-insurance association.' }),
    SwaggerResponse({ status: 201, description: 'Insurance Configuration Created Successfully' }),
    __param(0, CurrentUser()),
    __param(1, Param('pharmacyId', ParseIntPipe)),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, CreatePharmacyInsuranceDto]),
    __metadata("design:returntype", Promise)
], InsuranceController.prototype, "create", null);
__decorate([
    Patch(':id/status'),
    ApiOperation({ summary: 'Updates an existing association status' }),
    SwaggerResponse({ status: 200, description: 'Insurance Configuration status updated successfully.' }),
    __param(0, CurrentUser()),
    __param(1, Param('pharmacyId', ParseIntPipe)),
    __param(2, Param('id', ParseIntPipe)),
    __param(3, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Number, UpdatePharmacyInsuranceDto]),
    __metadata("design:returntype", Promise)
], InsuranceController.prototype, "updateStatus", null);
InsuranceController = __decorate([
    ApiTags('Insurance'),
    ApiBearerAuth(),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    Controller('api/pharmacy/:pharmacyId/insurances'),
    __metadata("design:paramtypes", [InsuranceService])
], InsuranceController);
export { InsuranceController };
//# sourceMappingURL=insurance.controller.js.map