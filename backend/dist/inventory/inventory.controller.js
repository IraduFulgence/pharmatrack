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
import { Controller, Get, Post, Patch, Delete, Param, Query, Body, UseGuards, Res, ParseIntPipe, UseInterceptors, UploadedFile, BadRequestException, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiQuery, ApiConsumes, } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { InventoryService } from './inventory.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { AddStockDto } from './dto/add-stock.dto.js';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto.js';
import { CreateMedicineDto } from './dto/create-medicine.dto.js';
import { UpdateMedicineDto } from './dto/update-medicine.dto.js';
import { UpdateBatchDto } from './dto/update-batch.dto.js';
import { QueryInventoryDto } from './dto/query-inventory.dto.js';
import { QueryReportDto } from './dto/query-report.dto.js';
import { CreatePackagingDto } from './dto/create-packaging.dto.js';
import { InvalidateCatalogueInterceptor } from '../cache/invalidate-catalogue.interceptor.js';
let InventoryController = class InventoryController {
    inventoryService;
    constructor(inventoryService) {
        this.inventoryService = inventoryService;
    }
    async getDashboard(user, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.getDashboardOverview(targetPharmacyId);
    }
    async searchCatalogue(user, search, dosageForm, requiresPrescription, page, limit, pharmacyId) {
        const targetPharmacyId = user.role === 'ADMIN' || user.role === 'SYSTEM_ADMIN'
            ? (pharmacyId ? Number(pharmacyId) : undefined)
            : await this.inventoryService.resolvePharmacyId(user);
        const reqPrescriptionBool = requiresPrescription === 'true'
            ? true
            : requiresPrescription === 'false'
                ? false
                : undefined;
        return this.inventoryService.searchCatalogue({
            search,
            dosageForm,
            requiresPrescription: reqPrescriptionBool,
            page: page ? Number(page) : undefined,
            limit: limit ? Number(limit) : undefined,
            pharmacyId: targetPharmacyId,
        });
    }
    async createMedicine(user, dto) {
        const isAdmin = user.role === 'ADMIN' || user.role === 'SYSTEM_ADMIN';
        const pharmacyId = isAdmin ? undefined : await this.inventoryService.resolvePharmacyId(user);
        return this.inventoryService.createMedicine(dto, pharmacyId);
    }
    async updateMedicine(user, id, dto, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.updateMedicine(id, dto, targetPharmacyId, user.role);
    }
    async getPharmacyMedicines(user, query, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.getPharmacyMedicines(targetPharmacyId, query);
    }
    async getMedicineDetails(user, id, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.getMedicineDetails(targetPharmacyId, id);
    }
    async addStock(user, dto, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.addStock(targetPharmacyId, dto, { email: user.email, pharmacyUserId: user.pharmacyUserId });
    }
    async stockIn(user, dto, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.addStock(targetPharmacyId, dto, { email: user.email, pharmacyUserId: user.pharmacyUserId });
    }
    async getBatches(user, query, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.getBatches(targetPharmacyId, query);
    }
    async getBatchDetails(user, id, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.getBatchDetails(targetPharmacyId, id);
    }
    async updateBatch(user, id, dto, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.updateBatch(targetPharmacyId, id, dto);
    }
    async adjustStock(user, dto, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.adjustStock(targetPharmacyId, dto, { email: user.email, pharmacyUserId: user.pharmacyUserId });
    }
    async getAlerts(user, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.getAlerts(targetPharmacyId);
    }
    async getNotifications(user, page, limit, unreadOnly, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.getNotifications(targetPharmacyId, {
            page: page ? Number(page) : undefined,
            limit: limit ? Number(limit) : undefined,
            unreadOnly: unreadOnly === 'true',
        });
    }
    async markNotificationRead(user, id, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.markNotificationRead(targetPharmacyId, id);
    }
    async scanAlerts(user, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.scanAndGenerateAlerts(targetPharmacyId);
    }
    async getTransactions(user, inventoryId, medicineId, transactionType, startDate, endDate, page, limit, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.getTransactions(targetPharmacyId, {
            inventoryId: inventoryId ? Number(inventoryId) : undefined,
            medicineId: medicineId ? Number(medicineId) : undefined,
            transactionType,
            startDate,
            endDate,
            page: page ? Number(page) : undefined,
            limit: limit ? Number(limit) : undefined,
        });
    }
    async getReport(user, query, res, pharmacyId) {
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        const result = await this.inventoryService.generateReport(targetPharmacyId, query);
        if (query.exportFormat === 'csv' && result.csvString !== undefined) {
            const filename = `inventory-report-${query.reportType.toLowerCase()}-${Date.now()}.csv`;
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.send(result.csvString);
            return;
        }
        res.json(result.response);
    }
    async downloadTemplate(format = 'xlsx', res) {
        const validFormat = format === 'csv' ? 'csv' : 'xlsx';
        const { buffer, contentType, filename } = this.inventoryService.downloadImportTemplate(validFormat);
        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(buffer);
    }
    async previewImport(user, file, pharmacyId) {
        if (!file || !file.buffer) {
            throw new BadRequestException('File is required for preview.');
        }
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.previewBulkImport(targetPharmacyId, file.buffer);
    }
    async importInventory(user, file, pharmacyId) {
        if (!file || !file.buffer) {
            throw new BadRequestException('File is required for inventory import.');
        }
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        return this.inventoryService.importBulkInventory(targetPharmacyId, file.buffer, { email: user.email, pharmacyUserId: user.pharmacyUserId });
    }
    async exportInventory(user, format, query, res, pharmacyId) {
        const validFormats = ['csv', 'xlsx', 'pdf', 'docx'];
        if (!validFormats.includes(format?.toLowerCase())) {
            throw new BadRequestException(`Export format must be one of: ${validFormats.join(', ')}.`);
        }
        const targetPharmacyId = await this.inventoryService.resolvePharmacyId(user, pharmacyId ? Number(pharmacyId) : undefined);
        const { buffer, contentType, filename } = await this.inventoryService.exportInventory(targetPharmacyId, query, format.toLowerCase());
        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(buffer);
    }
    async getPackaging(id) {
        return this.inventoryService.getPackaging(id);
    }
    async createPackaging(id, dto) {
        return this.inventoryService.createPackaging(id, dto);
    }
    async deletePackaging(id) {
        return this.inventoryService.deletePackaging(id);
    }
};
__decorate([
    Get('dashboard'),
    ApiOperation({ summary: 'Get pharmacy inventory dashboard overview' }),
    ApiQuery({ name: 'pharmacyId', required: false, description: 'Admin only tenant override' }),
    SwaggerResponse({ status: 200, description: 'Inventory dashboard statistics' }),
    __param(0, CurrentUser()),
    __param(1, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getDashboard", null);
__decorate([
    Get('catalogue'),
    ApiOperation({ summary: 'Search and browse medicine catalogue' }),
    ApiQuery({ name: 'pharmacyId', required: false, description: 'Filter by pharmacy or admin override' }),
    __param(0, CurrentUser()),
    __param(1, Query('search')),
    __param(2, Query('dosageForm')),
    __param(3, Query('requiresPrescription')),
    __param(4, Query('page')),
    __param(5, Query('limit')),
    __param(6, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "searchCatalogue", null);
__decorate([
    Post('medicines'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({
        summary: "Register a medicine: pharmacies save it to their own catalogue, then it syncs to the global catalogue",
    }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, CreateMedicineDto]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "createMedicine", null);
__decorate([
    Patch('medicines/:id'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({ summary: 'Update medicine details in the central catalogue' }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Body()),
    __param(3, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, UpdateMedicineDto, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "updateMedicine", null);
__decorate([
    Get('medicines'),
    ApiOperation({ summary: 'Get aggregated medicines in this pharmacy inventory' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, QueryInventoryDto, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getPharmacyMedicines", null);
__decorate([
    Get('medicines/:id'),
    ApiOperation({ summary: 'Get details of a specific medicine and all its batches in pharmacy' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getMedicineDetails", null);
__decorate([
    Post('batches'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({ summary: 'Receive new stock batch into inventory' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, AddStockDto, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "addStock", null);
__decorate([
    Post('stock-in'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({ summary: 'Alias for receiving new stock batch' }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, AddStockDto, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "stockIn", null);
__decorate([
    Get('batches'),
    ApiOperation({ summary: 'Get all batches with FEFO priority and filters' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, QueryInventoryDto, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getBatches", null);
__decorate([
    Get('batches/:id'),
    ApiOperation({ summary: 'Get batch details and its transaction history' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getBatchDetails", null);
__decorate([
    Patch('batches/:id'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({ summary: 'Update batch unit price, reorder level, or status' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Body()),
    __param(3, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, UpdateBatchDto, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "updateBatch", null);
__decorate([
    Post('adjustments'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({
        summary: 'Adjust inventory stock (Increase, Decrease, Damaged, Expired, Lost, Physical Count)',
    }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, StockAdjustmentDto, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "adjustStock", null);
__decorate([
    Get('alerts'),
    ApiOperation({ summary: 'Get low stock, expired, and expiring-soon alerts' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getAlerts", null);
__decorate([
    Get('notifications'),
    ApiOperation({ summary: 'Get inventory notifications for pharmacy' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('page')),
    __param(2, Query('limit')),
    __param(3, Query('unreadOnly')),
    __param(4, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getNotifications", null);
__decorate([
    Patch('notifications/:id/read'),
    ApiOperation({ summary: 'Mark an inventory notification as read' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('id', ParseIntPipe)),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "markNotificationRead", null);
__decorate([
    Post('notifications/scan-alerts'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({ summary: 'Scan inventory and generate new alert notifications' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "scanAlerts", null);
__decorate([
    Get('transactions'),
    ApiOperation({ summary: 'Get complete inventory transaction history' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query('inventoryId')),
    __param(2, Query('medicineId')),
    __param(3, Query('transactionType')),
    __param(4, Query('startDate')),
    __param(5, Query('endDate')),
    __param(6, Query('page')),
    __param(7, Query('limit')),
    __param(8, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getTransactions", null);
__decorate([
    Get('reports'),
    ApiOperation({ summary: 'Generate inventory report (JSON or CSV export)' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Query()),
    __param(2, Res()),
    __param(3, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, QueryReportDto, Object, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getReport", null);
__decorate([
    Get('template'),
    ApiOperation({ summary: 'Download inventory import template (CSV or Excel)' }),
    ApiQuery({ name: 'format', enum: ['csv', 'xlsx'], required: false }),
    __param(0, Query('format')),
    __param(1, Res()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "downloadTemplate", null);
__decorate([
    Post('import/preview'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({ summary: 'Preview and validate bulk inventory file before submission' }),
    ApiConsumes('multipart/form-data'),
    ApiQuery({ name: 'pharmacyId', required: false }),
    UseInterceptors(FileInterceptor('file')),
    __param(0, CurrentUser()),
    __param(1, UploadedFile()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, typeof (_b = typeof Express !== "undefined" && (_a = Express.Multer) !== void 0 && _a.File) === "function" ? _b : Object, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "previewImport", null);
__decorate([
    Post('import'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({ summary: 'Upload and process bulk inventory records' }),
    ApiConsumes('multipart/form-data'),
    ApiQuery({ name: 'pharmacyId', required: false }),
    UseInterceptors(FileInterceptor('file')),
    __param(0, CurrentUser()),
    __param(1, UploadedFile()),
    __param(2, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, typeof (_d = typeof Express !== "undefined" && (_c = Express.Multer) !== void 0 && _c.File) === "function" ? _d : Object, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "importInventory", null);
__decorate([
    Get('export/:format'),
    ApiOperation({ summary: 'Export inventory as CSV, Excel, PDF, or Word' }),
    ApiQuery({ name: 'pharmacyId', required: false }),
    __param(0, CurrentUser()),
    __param(1, Param('format')),
    __param(2, Query()),
    __param(3, Res()),
    __param(4, Query('pharmacyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, QueryInventoryDto, Object, String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "exportInventory", null);
__decorate([
    Get('medicines/:id/packaging'),
    ApiOperation({ summary: 'Get configured packaging units for a medicine' }),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getPackaging", null);
__decorate([
    Post('medicines/:id/packaging'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({ summary: 'Add a packaging configuration for a medicine' }),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, CreatePackagingDto]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "createPackaging", null);
__decorate([
    Delete('packaging/:id'),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'ADMIN', 'SYSTEM_ADMIN'),
    ApiOperation({ summary: 'Delete a packaging configuration' }),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "deletePackaging", null);
InventoryController = __decorate([
    ApiTags('Inventory'),
    ApiBearerAuth(),
    UseInterceptors(InvalidateCatalogueInterceptor),
    Controller('api/inventory'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('PHARMACY', 'PHARMACY_ADMIN', 'PHARMACIST', 'SALES_OFFICER', 'ADMIN', 'SYSTEM_ADMIN'),
    __metadata("design:paramtypes", [InventoryService])
], InventoryController);
export { InventoryController };
//# sourceMappingURL=inventory.controller.js.map