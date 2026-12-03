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
import { Controller, Get, Param, UseGuards, ForbiddenException, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { SalesOfficerService } from './sales-officer.service.js';
let SalesOfficerController = class SalesOfficerController {
    service;
    constructor(service) {
        this.service = service;
    }
    checkOfficerAccess(user, salesOfficerId) {
        const isAdmin = user.role === 'ADMIN' || user.role === 'SYSTEM_ADMIN' || user.role === 'PHARMACY_ADMIN';
        if (!isAdmin && Number(user.sub) !== Number(salesOfficerId)) {
            throw new ForbiddenException('Access denied. You can only view your own sales officer records.');
        }
    }
    async getInventory(user, id) {
        this.checkOfficerAccess(user, id);
        return this.service.getInventory(id);
    }
    async getSales(user, id) {
        this.checkOfficerAccess(user, id);
        return this.service.getSales(id);
    }
    async getAssignments(user, id) {
        this.checkOfficerAccess(user, id);
        return this.service.getAssignments(id);
    }
};
__decorate([
    Get('inventory'),
    ApiOperation({ summary: 'Get inventory for the pharmacy assigned to the sales officer' }),
    __param(0, CurrentUser()),
    __param(1, Param('salesOfficerId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], SalesOfficerController.prototype, "getInventory", null);
__decorate([
    Get('sales'),
    ApiOperation({ summary: 'Get sales/billing data for the pharmacy assigned to the sales officer' }),
    __param(0, CurrentUser()),
    __param(1, Param('salesOfficerId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], SalesOfficerController.prototype, "getSales", null);
__decorate([
    Get('assignments'),
    ApiOperation({ summary: 'Get tasks/assignments given by the pharmacy admin to the sales officer' }),
    __param(0, CurrentUser()),
    __param(1, Param('salesOfficerId', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], SalesOfficerController.prototype, "getAssignments", null);
SalesOfficerController = __decorate([
    ApiTags('Sales Officer'),
    ApiBearerAuth(),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('SALES_OFFICER', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    Controller('api/sales-officer/:salesOfficerId'),
    __metadata("design:paramtypes", [SalesOfficerService])
], SalesOfficerController);
export { SalesOfficerController };
//# sourceMappingURL=sales-officer.controller.js.map