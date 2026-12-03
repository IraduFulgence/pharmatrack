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
import { BadRequestException, Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, Res, UploadedFile, UseGuards, UseInterceptors, } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { MedicineCatalogueService } from './medicine-catalogue.service.js';
import { CatalogueMedicineDto, CreateCategoryDto, UpdateCatalogueMedicineDto } from './dto/catalogue.dto.js';
import { InvalidateCatalogueInterceptor } from '../cache/invalidate-catalogue.interceptor.js';
const IMPORT_LIMITS = { limits: { fileSize: 5 * 1024 * 1024, files: 1 } };
let MedicineCatalogueController = class MedicineCatalogueController {
    catalogue;
    constructor(catalogue) {
        this.catalogue = catalogue;
    }
    list(q, categoryId, scope, page, limit) {
        return this.catalogue.listMedicines({ q, categoryId, scope, page, limit });
    }
    categories() {
        return this.catalogue.listCategories();
    }
    createCategory(dto) {
        return this.catalogue.createCategory(dto);
    }
    template(format, res) {
        const file = this.catalogue.catalogueTemplate(format === 'csv' ? 'csv' : 'xlsx');
        res.setHeader('Content-Type', file.contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
        res.send(file.buffer);
    }
    preview(file) {
        if (!file?.buffer)
            throw new BadRequestException('Choose a CSV or Excel file.');
        return this.catalogue.previewImport(file.buffer);
    }
    import(file) {
        if (!file?.buffer)
            throw new BadRequestException('Choose a CSV or Excel file.');
        return this.catalogue.importCatalogue(file.buffer);
    }
    get(id) {
        return this.catalogue.getMedicine(id);
    }
    create(dto) {
        return this.catalogue.createMedicine(dto);
    }
    update(id, dto) {
        return this.catalogue.updateMedicine(id, dto);
    }
};
__decorate([
    Get(),
    ApiOperation({ summary: 'List medicines (scope: CATALOGUE, PHARMACY or ALL)' }),
    ApiQuery({ name: 'q', required: false }),
    ApiQuery({ name: 'categoryId', required: false, description: "A category ID, or 'none'" }),
    ApiQuery({ name: 'scope', required: false, enum: ['CATALOGUE', 'PHARMACY', 'ALL'] }),
    ApiQuery({ name: 'page', required: false }),
    ApiQuery({ name: 'limit', required: false }),
    __param(0, Query('q')),
    __param(1, Query('categoryId')),
    __param(2, Query('scope')),
    __param(3, Query('page')),
    __param(4, Query('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], MedicineCatalogueController.prototype, "list", null);
__decorate([
    Get('categories'),
    ApiOperation({ summary: 'Medicine categories' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MedicineCatalogueController.prototype, "categories", null);
__decorate([
    Post('categories'),
    ApiOperation({ summary: 'Add a medicine category' }),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateCategoryDto]),
    __metadata("design:returntype", void 0)
], MedicineCatalogueController.prototype, "createCategory", null);
__decorate([
    Get('import/template'),
    ApiOperation({ summary: 'Download the catalogue import template' }),
    ApiQuery({ name: 'format', enum: ['xlsx', 'csv'], required: false }),
    __param(0, Query('format')),
    __param(1, Res()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], MedicineCatalogueController.prototype, "template", null);
__decorate([
    Post('import/preview'),
    ApiOperation({ summary: 'Check a catalogue file and show what will be added or updated' }),
    ApiConsumes('multipart/form-data'),
    UseInterceptors(FileInterceptor('file', IMPORT_LIMITS)),
    __param(0, UploadedFile()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [typeof (_b = typeof Express !== "undefined" && (_a = Express.Multer) !== void 0 && _a.File) === "function" ? _b : Object]),
    __metadata("design:returntype", void 0)
], MedicineCatalogueController.prototype, "preview", null);
__decorate([
    Post('import'),
    ApiOperation({ summary: 'Import the valid rows of a catalogue file' }),
    ApiConsumes('multipart/form-data'),
    UseInterceptors(FileInterceptor('file', IMPORT_LIMITS)),
    __param(0, UploadedFile()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [typeof (_d = typeof Express !== "undefined" && (_c = Express.Multer) !== void 0 && _c.File) === "function" ? _d : Object]),
    __metadata("design:returntype", void 0)
], MedicineCatalogueController.prototype, "import", null);
__decorate([
    Get(':id'),
    ApiOperation({ summary: 'One medicine' }),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], MedicineCatalogueController.prototype, "get", null);
__decorate([
    Post(),
    ApiOperation({ summary: 'Add a medicine to the shared catalogue' }),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CatalogueMedicineDto]),
    __metadata("design:returntype", void 0)
], MedicineCatalogueController.prototype, "create", null);
__decorate([
    Patch(':id'),
    ApiOperation({ summary: 'Edit a medicine (category, what it treats, age limits, dosage...)' }),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdateCatalogueMedicineDto]),
    __metadata("design:returntype", void 0)
], MedicineCatalogueController.prototype, "update", null);
MedicineCatalogueController = __decorate([
    ApiTags('Admin Medicine Catalogue'),
    ApiBearerAuth(),
    UseInterceptors(InvalidateCatalogueInterceptor),
    Controller('api/admin/medicines'),
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles('ADMIN', 'SYSTEM_ADMIN'),
    __metadata("design:paramtypes", [MedicineCatalogueService])
], MedicineCatalogueController);
export { MedicineCatalogueController };
let MedicineCategoriesController = class MedicineCategoriesController {
    catalogue;
    constructor(catalogue) {
        this.catalogue = catalogue;
    }
    categories() {
        return this.catalogue.listCategories();
    }
};
__decorate([
    Get(),
    ApiOperation({ summary: 'Medicine categories' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MedicineCategoriesController.prototype, "categories", null);
MedicineCategoriesController = __decorate([
    ApiTags('Medicine Categories'),
    ApiBearerAuth(),
    UseInterceptors(InvalidateCatalogueInterceptor),
    Controller('api/medicine-categories'),
    UseGuards(JwtAuthGuard),
    __metadata("design:paramtypes", [MedicineCatalogueService])
], MedicineCategoriesController);
export { MedicineCategoriesController };
//# sourceMappingURL=medicine-catalogue.controller.js.map