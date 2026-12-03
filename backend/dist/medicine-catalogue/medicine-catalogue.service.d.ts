import { DatabaseService } from '../database/database.service.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import { CacheService } from '../cache/cache.service.js';
import type { CatalogueMedicineDto, CreateCategoryDto, UpdateCatalogueMedicineDto } from './dto/catalogue.dto.js';
export declare const CATALOGUE_TEMPLATE_COLUMNS: string[];
export interface CatalogueImportRow {
    rowNumber: number;
    medicineName: string;
    genericName: string | null;
    brandName: string | null;
    strength: string | null;
    dosageForm: string | null;
    categoryId: number | null;
    categoryName: string | null;
    indications: string[];
    minAgeYears: number | null;
    maxAgeYears: number | null;
    dosageNotes: string | null;
    requiresPrescription: boolean | null;
    description: string | null;
    action: 'CREATE' | 'UPDATE';
    existingMedicineId: number | null;
    isValid: boolean;
    errors: string[];
}
export declare class MedicineCatalogueService {
    private readonly db;
    private readonly cache?;
    constructor(db: DatabaseService, cache?: CacheService | undefined);
    listCategories(): Promise<ApiResponse>;
    private loadCategories;
    createCategory(dto: CreateCategoryDto): Promise<ApiResponse>;
    listMedicines(query: {
        q?: string;
        categoryId?: string;
        scope?: string;
        page?: string;
        limit?: string;
    }): Promise<ApiResponse>;
    getMedicine(medicineId: number): Promise<ApiResponse>;
    private checkAges;
    private checkCategory;
    private duplicate;
    createMedicine(dto: CatalogueMedicineDto): Promise<ApiResponse>;
    updateMedicine(medicineId: number, dto: UpdateCatalogueMedicineDto): Promise<ApiResponse>;
    catalogueTemplate(format: 'csv' | 'xlsx'): {
        buffer: Buffer;
        contentType: string;
        filename: string;
    };
    parseCatalogueFile(buffer: Buffer): Promise<{
        rows: CatalogueImportRow[];
        totalRows: number;
        validRows: number;
        invalidRows: number;
    }>;
    previewImport(buffer: Buffer): Promise<ApiResponse>;
    importCatalogue(buffer: Buffer): Promise<ApiResponse>;
}
