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
import { Controller, Get, Post, Patch, Param, Query, Body, UseGuards, Res, NotFoundException, ParseIntPipe, UseInterceptors, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiBody, } from '@nestjs/swagger';
import path from 'node:path';
import fs from 'node:fs';
import { AdminService } from './admin.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { CreateAdminDto } from './dto/create-admin.dto.js';
import { RejectPharmacyDto } from './dto/reject-pharmacy.dto.js';
import { UpdatePatientDto } from './dto/update-patient.dto.js';
import { UpdateSalesOfficerDto } from './dto/update-sales-officer.dto.js';
import { TransferSalesOfficerDto } from './dto/transfer-sales-officer.dto.js';
import { CreatePharmacyDto } from './dto/create-pharmacy.dto.js';
import { UpdatePharmacyDto } from './dto/update-pharmacy.dto.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { QueryActivityDto } from '../staff/dto/query-activity.dto.js';
import { InvalidateCatalogueInterceptor } from '../cache/invalidate-catalogue.interceptor.js';
let AdminController = class AdminController {
    adminService;
    constructor(adminService) {
        this.adminService = adminService;
    }
    async getDashboardStats() {
        return this.adminService.getDashboardStats();
    }
    async listPatients(search, status, page, limit) {
        return this.adminService.listPatients(search, status, Number(page) || 1, Number(limit) || 20);
    }
    async getPatient(id) {
        return this.adminService.getPatient(id);
    }
    async updatePatient(id, dto) {
        return this.adminService.updatePatient(id, dto);
    }
    async togglePatientStatus(id) {
        return this.adminService.togglePatientStatus(id);
    }
    async createPatient(dto, user) {
        return this.adminService.createPatient(dto, user.sub);
    }
    async listPharmacies(search, status, page, limit) {
        return this.adminService.listPharmacies(search, status, Number(page) || 1, Number(limit) || 20);
    }
    async getPharmacy(id) {
        return this.adminService.getPharmacy(id);
    }
    async approvePharmacy(id, user) {
        return this.adminService.approvePharmacy(id, user.sub);
    }
    async rejectPharmacy(id, dto, user) {
        return this.adminService.rejectPharmacy(id, user.sub, dto);
    }
    async getPharmacyCertificate(id, type, res) {
        if (!['pharmacy', 'rdb'].includes(type)) {
            throw new NotFoundException('Certificate type must be "pharmacy" or "rdb".');
        }
        const filePath = await this.adminService.getPharmacyCertificatePath(id, type);
        if (!filePath) {
            throw new NotFoundException('Certificate file not found.');
        }
        const absolutePath = path.resolve(filePath);
        if (!fs.existsSync(absolutePath)) {
            throw new NotFoundException('Certificate file not found on disk.');
        }
        res.sendFile(absolutePath);
    }
    async createPharmacy(dto, user) {
        return this.adminService.createPharmacy(dto, user.sub);
    }
    async updatePharmacy(id, dto, user) {
        return this.adminService.updatePharmacy(id, dto, user.sub);
    }
    async togglePharmacyStatus(id, user) {
        return this.adminService.togglePharmacyStatus(id, user.sub);
    }
    async getPharmacyActivities(id, query) {
        return this.adminService.getPharmacyActivities(id, query);
    }
    async getSystemOverviewReport() {
        return this.adminService.getSystemOverviewReport();
    }
    async listAdmins() {
        return this.adminService.listAdmins();
    }
    async createAdmin(dto, user) {
        return this.adminService.createAdmin(dto, user.sub);
    }
    async updateSalesOfficer(id, dto, user) {
        return this.adminService.updateSalesOfficerProfile(id, dto, user.sub);
    }
    async transferSalesOfficer(id, dto, user) {
        return this.adminService.transferSalesOfficer(id, dto.targetPharmacyId, user.sub);
    }
};
__decorate([
    Get('dashboard/stats'),
    ApiOperation({ summary: 'Get admin dashboard statistics' }),
    SwaggerResponse({ status: 200, description: 'Dashboard statistics.' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getDashboardStats", null);
__decorate([
    Get('patients'),
    ApiOperation({ summary: 'List all patients with search and pagination' }),
    __param(0, Query('search')),
    __param(1, Query('status')),
    __param(2, Query('page')),
    __param(3, Query('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "listPatients", null);
__decorate([
    Get('patients/:id'),
    ApiOperation({ summary: 'Get a single patient by ID' }),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getPatient", null);
__decorate([
    Patch('patients/:id'),
    ApiOperation({ summary: 'Update patient information' }),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdatePatientDto]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "updatePatient", null);
__decorate([
    Patch('patients/:id/toggle-status'),
    ApiOperation({ summary: 'Toggle patient active/inactive status' }),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "togglePatientStatus", null);
__decorate([
    Post('patients'),
    ApiOperation({ summary: 'Create a new patient account by admin' }),
    SwaggerResponse({ status: 201, description: 'Patient created successfully.' }),
    __param(0, Body()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreatePatientDto, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "createPatient", null);
__decorate([
    Get('pharmacies'),
    ApiOperation({ summary: 'List all pharmacies with search, filter, and pagination' }),
    __param(0, Query('search')),
    __param(1, Query('status')),
    __param(2, Query('page')),
    __param(3, Query('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "listPharmacies", null);
__decorate([
    Get('pharmacies/:id'),
    ApiOperation({ summary: 'Get a single pharmacy by ID' }),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getPharmacy", null);
__decorate([
    Patch('pharmacies/:id/approve'),
    ApiOperation({ summary: 'Approve a pharmacy' }),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "approvePharmacy", null);
__decorate([
    Patch('pharmacies/:id/reject'),
    ApiOperation({ summary: 'Reject a pharmacy with a reason' }),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, RejectPharmacyDto, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "rejectPharmacy", null);
__decorate([
    Get('pharmacies/:id/certificate/:type'),
    ApiOperation({ summary: 'Download pharmacy certificate document' }),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Param('type')),
    __param(2, Res()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, String, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getPharmacyCertificate", null);
__decorate([
    Post('pharmacies'),
    ApiOperation({ summary: 'Create a new pharmacy account by admin' }),
    SwaggerResponse({ status: 201, description: 'Pharmacy created successfully.' }),
    __param(0, Body()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreatePharmacyDto, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "createPharmacy", null);
__decorate([
    Patch('pharmacies/:id'),
    ApiOperation({ summary: 'Update pharmacy details by System Admin' }),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdatePharmacyDto, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "updatePharmacy", null);
__decorate([
    Patch('pharmacies/:id/toggle-status'),
    ApiOperation({ summary: 'Toggle pharmacy active/suspended status' }),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "togglePharmacyStatus", null);
__decorate([
    Get('pharmacies/:id/activities'),
    ApiOperation({ summary: 'Get audit activity logs for a pharmacy' }),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, QueryActivityDto]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getPharmacyActivities", null);
__decorate([
    Get('reports/system-overview'),
    ApiOperation({ summary: 'Get comprehensive system overview report' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getSystemOverviewReport", null);
__decorate([
    Get('administrators'),
    ApiOperation({ summary: 'List all administrators' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "listAdmins", null);
__decorate([
    Post('administrators'),
    ApiOperation({ summary: 'Create a new admin account' }),
    __param(0, Body()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateAdminDto, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "createAdmin", null);
__decorate([
    Patch('sales-officers/:id'),
    ApiOperation({ summary: 'Update sales officer profile (name, email, phone)' }),
    ApiBody({ type: UpdateSalesOfficerDto }),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdateSalesOfficerDto, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "updateSalesOfficer", null);
__decorate([
    Patch('sales-officers/:id/transfer'),
    ApiOperation({ summary: 'Transfer sales officer to another pharmacy' }),
    ApiBody({ type: TransferSalesOfficerDto }),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, TransferSalesOfficerDto, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "transferSalesOfficer", null);
AdminController = __decorate([
    ApiTags('Admin'),
    ApiBearerAuth(),
    UseInterceptors(InvalidateCatalogueInterceptor),
    Controller('api/admin'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('ADMIN'),
    __metadata("design:paramtypes", [AdminService])
], AdminController);
export { AdminController };
//# sourceMappingURL=admin.controller.js.map