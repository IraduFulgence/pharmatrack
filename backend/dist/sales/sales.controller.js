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
import { Controller, Get, Post, Patch, Param, Query, Body, UseGuards, Res, ParseIntPipe, UseInterceptors, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, } from '@nestjs/swagger';
import { SalesService } from './sales.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { CreateSaleDto, VerifyPrescriptionDto } from './dto/create-sale.dto.js';
import { CalculateBillDto } from './dto/calculate-bill.dto.js';
import { QuerySalesDto } from './dto/query-sales.dto.js';
import { RefundSaleDto } from './dto/refund-sale.dto.js';
import { UpdateClaimDto } from './dto/update-claim.dto.js';
import { RegisterSalePatientDto } from './dto/register-sale-patient.dto.js';
import { InvalidateCatalogueInterceptor } from '../cache/invalidate-catalogue.interceptor.js';
let SalesController = class SalesController {
    salesService;
    constructor(salesService) {
        this.salesService = salesService;
    }
    async getDashboard(user, period, startDate, endDate, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.getSalesDashboard(targetPharmacyId, {
            period,
            startDate,
            endDate,
        });
    }
    async searchMedicines(user, query, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.searchMedicinesForPos(targetPharmacyId, query || '');
    }
    async searchPatients(user, query, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.searchPatients(targetPharmacyId, query || '', user.role === 'ADMIN');
    }
    async registerWalkinPatient(user, dto, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.registerWalkinPatient(targetPharmacyId, dto, { email: user.email, pharmacyUserId: user.pharmacyUserId });
    }
    async verifyPrescription(user, dto, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.verifyPrescription(targetPharmacyId, dto);
    }
    async searchPrescriptions(user, query, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.searchPrescriptions(targetPharmacyId, query);
    }
    async getInsuranceProviders(user, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.getInsuranceProviders(targetPharmacyId);
    }
    async calculateBill(user, dto, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.calculateBill(targetPharmacyId, dto);
    }
    async createSale(user, dto, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.createSale(targetPharmacyId, dto, { email: user.email, pharmacyUserId: user.pharmacyUserId });
    }
    async getSales(user, query, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.getSalesHistory(targetPharmacyId, query);
    }
    async getClaimsSummary(user, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.getClaimsSummary(targetPharmacyId);
    }
    async getClaims(user, providerId, status, startDate, endDate, page, limit, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.getInsuranceClaims(targetPharmacyId, {
            providerId: providerId ? Number(providerId) : undefined,
            status,
            startDate,
            endDate,
            page: page ? Number(page) : undefined,
            limit: limit ? Number(limit) : undefined,
        });
    }
    async updateClaimStatus(user, id, dto, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.updateClaimStatus(targetPharmacyId, id, dto, { email: user.email, pharmacyUserId: user.pharmacyUserId });
    }
    async getReceipt(user, id, res, format, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        const result = await this.salesService.getReceipt(targetPharmacyId, id);
        if (format === 'html') {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.send(result.data.html);
            return;
        }
        res.json(result);
    }
    async getSaleById(user, id, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.getSaleById(targetPharmacyId, id);
    }
    async refundSale(user, id, dto, pharmacyId) {
        const targetPharmacyId = await this.salesService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.salesService.refundSale(targetPharmacyId, id, dto, { email: user.email, pharmacyUserId: user.pharmacyUserId });
    }
};
__decorate([
    Get('dashboard'),
    ApiOperation({ summary: 'Get sales dashboard statistics' }),
    ApiQuery({ name: 'period', required: false, enum: ['today', 'week', 'month', 'custom'] }),
    ApiQuery({ name: 'startDate', required: false }),
    ApiQuery({ name: 'endDate', required: false }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('period')),
    __param(2, Query('startDate')),
    __param(3, Query('endDate')),
    __param(4, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "getDashboard", null);
__decorate([
    Get('pos/search-medicines'),
    ApiOperation({ summary: 'Search available non-expired medicines and batches in pharmacy' }),
    ApiQuery({ name: 'query', required: true }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('query')),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "searchMedicines", null);
__decorate([
    Get('patients/search'),
    ApiOperation({ summary: 'Search existing registered patients belonging to this pharmacy' }),
    ApiQuery({ name: 'query', required: false }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('query')),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "searchPatients", null);
__decorate([
    Post('patients/register-walkin'),
    ApiOperation({ summary: 'Quick register a patient during checkout and associate with pharmacy' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, RegisterSalePatientDto, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "registerWalkinPatient", null);
__decorate([
    Post('prescriptions/verify'),
    ApiOperation({ summary: 'Check a prescription number / SMS code against the patient and cart before dispensing' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, VerifyPrescriptionDto, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "verifyPrescription", null);
__decorate([
    Get('prescriptions/search'),
    ApiOperation({ summary: 'Search prescriptions to dispense at POS' }),
    ApiQuery({ name: 'query', required: false }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('query')),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "searchPrescriptions", null);
__decorate([
    Get('insurance-providers'),
    ApiOperation({ summary: 'Get all active registered insurance providers' }),
    __param(0, CurrentUser()),
    __param(1, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "getInsuranceProviders", null);
__decorate([
    Post('calculate-bill'),
    ApiOperation({ summary: 'Preview automatic bill calculation for POS items' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, CalculateBillDto, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "calculateBill", null);
__decorate([
    Post(),
    ApiOperation({ summary: 'Complete sales transaction, deduct stock, and generate receipt' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, CreateSaleDto, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "createSale", null);
__decorate([
    Get(),
    ApiOperation({ summary: 'Get sales history with filters and pagination' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, QuerySalesDto, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "getSales", null);
__decorate([
    Get('claims/summary'),
    ApiOperation({ summary: 'Get summary statistics of insurance claims' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "getClaimsSummary", null);
__decorate([
    Get('claims'),
    ApiOperation({ summary: 'List insurance claims with filters' }),
    ApiQuery({ name: 'providerId', required: false }),
    ApiQuery({ name: 'status', required: false }),
    ApiQuery({ name: 'startDate', required: false }),
    ApiQuery({ name: 'endDate', required: false }),
    ApiQuery({ name: 'page', required: false }),
    ApiQuery({ name: 'limit', required: false }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('providerId')),
    __param(2, Query('status')),
    __param(3, Query('startDate')),
    __param(4, Query('endDate')),
    __param(5, Query('page')),
    __param(6, Query('limit')),
    __param(7, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "getClaims", null);
__decorate([
    Patch('claims/:id/status'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({ summary: 'Update claim status, approval, or insurance payment' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Body()),
    __param(3, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, UpdateClaimDto, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "updateClaimStatus", null);
__decorate([
    Get(':id/receipt'),
    ApiOperation({ summary: 'Get official sale receipt (JSON data or printable HTML)' }),
    ApiQuery({ name: 'format', required: false, enum: ['json', 'html'] }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Res()),
    __param(3, Query('format')),
    __param(4, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Object, String, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "getReceipt", null);
__decorate([
    Get(':id'),
    ApiOperation({ summary: 'Get single sale details with items and payments' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "getSaleById", null);
__decorate([
    Post(':id/refund'),
    ApiOperation({ summary: 'Process sales refund or cancellation and restore inventory' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Body()),
    __param(3, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, RefundSaleDto, String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "refundSale", null);
SalesController = __decorate([
    ApiTags('Sales & Billing'),
    ApiBearerAuth(),
    UseInterceptors(InvalidateCatalogueInterceptor),
    Controller('api/sales'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'PHARMACIST', 'SALES_OFFICER', 'ADMIN', 'SYSTEM_ADMIN'),
    __metadata("design:paramtypes", [SalesService])
], SalesController);
export { SalesController };
//# sourceMappingURL=sales.controller.js.map