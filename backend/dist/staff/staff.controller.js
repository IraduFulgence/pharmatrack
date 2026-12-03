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
import { Controller, Get, Post, Patch, Param, Query, Body, UseGuards, ParseIntPipe, UseInterceptors, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiQuery, } from '@nestjs/swagger';
import { StaffService } from './staff.service.js';
import { ActivityLogService } from './activity-log.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { CreateStaffDto } from './dto/create-staff.dto.js';
import { UpdateStaffDto } from './dto/update-staff.dto.js';
import { ActivateStaffDto } from './dto/activate-staff.dto.js';
import { QueryStaffDto } from './dto/query-staff.dto.js';
import { QueryActivityDto } from './dto/query-activity.dto.js';
import { UpdatePharmacyProfileDto } from './dto/update-pharmacy-profile.dto.js';
import { InvalidateCatalogueInterceptor } from '../cache/invalidate-catalogue.interceptor.js';
let StaffController = class StaffController {
    staffService;
    activityLogService;
    constructor(staffService, activityLogService) {
        this.staffService = staffService;
        this.activityLogService = activityLogService;
    }
    async activateAccount(dto) {
        return this.staffService.activateAccount(dto);
    }
    async registerStaff(user, dto, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.staffService.registerStaff(targetPharmacyId, dto, user.pharmacyUserId || user.sub);
    }
    async listStaff(user, query, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.staffService.listStaff(targetPharmacyId, query);
    }
    async getStaffById(user, id, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.staffService.getStaffById(targetPharmacyId, id);
    }
    async updateStaff(user, id, dto, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.staffService.updateStaff(targetPharmacyId, id, dto, user.pharmacyUserId);
    }
    async toggleStaffStatus(user, id, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.staffService.toggleStaffStatus(targetPharmacyId, id, user.pharmacyUserId);
    }
    async reissueActivationCode(user, id, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.staffService.reissueActivationCode(targetPharmacyId, id, user.pharmacyUserId);
    }
    async getPharmacyActivities(user, query, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.activityLogService.getLogs(targetPharmacyId, query);
    }
    async getStaffActivity(user, id, query, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.activityLogService.getLogs(targetPharmacyId, { ...query, staffId: id });
    }
    async getStaffSalesReport(user, period, staffId, startDate, endDate, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.staffService.getStaffSalesReport(targetPharmacyId, {
            period,
            staffId: staffId ? Number(staffId) : undefined,
            startDate,
            endDate,
        });
    }
    async getStaffInventoryOperationsReport(user, staffId, type, startDate, endDate, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.staffService.getStaffInventoryOperationsReport(targetPharmacyId, {
            staffId: staffId ? Number(staffId) : undefined,
            type,
            startDate,
            endDate,
        });
    }
    async updatePharmacyProfile(user, dto, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.staffService.updatePharmacyProfile(targetPharmacyId, dto, user.pharmacyUserId);
    }
    async getMyPersonalReport(user, period) {
        const pharmacyId = user.pharmacyId || user.sub;
        const staffUserId = user.pharmacyUserId || user.sub;
        return this.staffService.getMyPersonalReport(pharmacyId, staffUserId, period);
    }
    async getInventoryMonitor(user, pharmacyId) {
        const targetPharmacyId = await this.staffService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.staffService.getInventoryMonitor(targetPharmacyId);
    }
};
__decorate([
    Post('staff/activate'),
    ApiOperation({ summary: 'Activate staff account with temporary code and set new password' }),
    SwaggerResponse({ status: 200, description: 'Account activated successfully.' }),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ActivateStaffDto]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "activateAccount", null);
__decorate([
    Post('pharmacy/staff'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY_ADMIN', 'PHARMACY', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Register a new Sales Officer or Pharmacist with temporary credentials' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, CreateStaffDto, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "registerStaff", null);
__decorate([
    Get('pharmacy/staff'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY_ADMIN', 'PHARMACY', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'List all staff members belonging to the pharmacy' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, QueryStaffDto, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "listStaff", null);
__decorate([
    Get('pharmacy/staff/:id'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY_ADMIN', 'PHARMACY', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Get details of an individual staff member' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "getStaffById", null);
__decorate([
    Patch('pharmacy/staff/:id'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY_ADMIN', 'PHARMACY', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Update staff member information' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Body()),
    __param(3, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, UpdateStaffDto, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "updateStaff", null);
__decorate([
    Patch('pharmacy/staff/:id/toggle-status'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY_ADMIN', 'PHARMACY', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Suspend or reactivate a staff member account' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "toggleStaffStatus", null);
__decorate([
    Post('pharmacy/staff/:id/reissue-code'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY_ADMIN', 'PHARMACY', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Reissue temporary activation code for unactivated staff member' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "reissueActivationCode", null);
__decorate([
    Get('pharmacy/activities'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY_ADMIN', 'PHARMACY', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'View staff activity monitoring logs for the pharmacy' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, QueryActivityDto, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "getPharmacyActivities", null);
__decorate([
    Get('pharmacy/staff/:id/activity'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY_ADMIN', 'PHARMACY', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'View activity history of an individual employee' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Query()),
    __param(3, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, QueryActivityDto, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "getStaffActivity", null);
__decorate([
    Get('pharmacy/reports/staff-sales'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY_ADMIN', 'PHARMACY', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Get daily, weekly, monthly and total sales performance per employee' }),
    ApiQuery({ name: 'period', required: false, enum: ['today', 'week', 'month', 'custom'] }),
    ApiQuery({ name: 'staffId', required: false }),
    ApiQuery({ name: 'startDate', required: false }),
    ApiQuery({ name: 'endDate', required: false }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('period')),
    __param(2, Query('staffId')),
    __param(3, Query('startDate')),
    __param(4, Query('endDate')),
    __param(5, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "getStaffSalesReport", null);
__decorate([
    Get('pharmacy/reports/inventory-operations'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY_ADMIN', 'PHARMACY', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Get stock-in, stock-out, damaged stock, and adjustments per employee' }),
    ApiQuery({ name: 'staffId', required: false }),
    ApiQuery({ name: 'type', required: false }),
    ApiQuery({ name: 'startDate', required: false }),
    ApiQuery({ name: 'endDate', required: false }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('staffId')),
    __param(2, Query('type')),
    __param(3, Query('startDate')),
    __param(4, Query('endDate')),
    __param(5, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "getStaffInventoryOperationsReport", null);
__decorate([
    Patch('pharmacy/profile'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY_ADMIN', 'PHARMACY', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Update pharmacy details (name, address, location, telephone, email)' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdatePharmacyProfileDto, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "updatePharmacyProfile", null);
__decorate([
    Get('staff/my-reports'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACIST', 'SALES_OFFICER', 'PHARMACY_ADMIN', 'PHARMACY'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Get personal sales and dispensing performance report' }),
    ApiQuery({ name: 'period', required: false, enum: ['today', 'week', 'month', 'all'] }),
    __param(0, CurrentUser()),
    __param(1, Query('period')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "getMyPersonalReport", null);
__decorate([
    Get('staff/inventory-updates'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACIST', 'SALES_OFFICER', 'PHARMACY_ADMIN', 'PHARMACY', 'ADMIN'),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Monitor real-time inventory updates (New stock, stock out, low stock, damaged stock)' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "getInventoryMonitor", null);
StaffController = __decorate([
    ApiTags('Pharmacy Staff & RBAC'),
    UseInterceptors(InvalidateCatalogueInterceptor),
    Controller('api'),
    __metadata("design:paramtypes", [StaffService,
        ActivityLogService])
], StaffController);
export { StaffController };
//# sourceMappingURL=staff.controller.js.map