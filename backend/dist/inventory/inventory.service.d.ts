import { DatabaseService } from '../database/database.service.js';
import type { AddStockDto } from './dto/add-stock.dto.js';
import type { StockAdjustmentDto } from './dto/stock-adjustment.dto.js';
import type { CreateMedicineDto } from './dto/create-medicine.dto.js';
import type { UpdateMedicineDto } from './dto/update-medicine.dto.js';
import type { UpdateBatchDto } from './dto/update-batch.dto.js';
import type { QueryInventoryDto } from './dto/query-inventory.dto.js';
import type { QueryReportDto } from './dto/query-report.dto.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
import type { CreatePackagingDto } from './dto/create-packaging.dto.js';
import type { ActorRef } from '../common/interfaces/actor-ref.interface.js';
export declare class InventoryService {
    private readonly db;
    private readonly logger;
    constructor(db: DatabaseService);
    resolvePharmacyId(user: JwtPayload, requestedPharmacyId?: number): Promise<number>;
    private getPharmacyUserId;
    getDashboardOverview(pharmacyId: number): Promise<ApiResponse>;
    searchCatalogue(query: {
        search?: string;
        dosageForm?: string;
        requiresPrescription?: boolean;
        page?: number;
        limit?: number;
        pharmacyId?: number;
    }): Promise<ApiResponse>;
    private cleanClassification;
    createMedicine(dto: CreateMedicineDto, pharmacyId?: number): Promise<ApiResponse>;
    updateMedicine(medicineId: number, dto: UpdateMedicineDto, pharmacyId?: number, userRole?: string): Promise<ApiResponse>;
    getPharmacyMedicines(pharmacyId: number, query: QueryInventoryDto): Promise<ApiResponse>;
    getMedicineDetails(pharmacyId: number, medicineId: number): Promise<ApiResponse>;
    addStock(pharmacyId: number, dto: AddStockDto, userEmail?: ActorRef): Promise<ApiResponse>;
    adjustStock(pharmacyId: number, dto: StockAdjustmentDto, userEmail?: ActorRef): Promise<ApiResponse>;
    getBatches(pharmacyId: number, query: QueryInventoryDto): Promise<ApiResponse>;
    getBatchDetails(pharmacyId: number, inventoryId: number): Promise<ApiResponse>;
    updateBatch(pharmacyId: number, inventoryId: number, dto: UpdateBatchDto): Promise<ApiResponse>;
    getAlerts(pharmacyId: number): Promise<ApiResponse>;
    getNotifications(pharmacyId: number, query: {
        page?: number;
        limit?: number;
        unreadOnly?: boolean;
    }): Promise<ApiResponse>;
    markNotificationRead(pharmacyId: number, notificationId: number): Promise<ApiResponse>;
    scanAndGenerateAlerts(pharmacyId: number): Promise<ApiResponse>;
    getTransactions(pharmacyId: number, query: {
        inventoryId?: number;
        medicineId?: number;
        transactionType?: string;
        startDate?: string;
        endDate?: string;
        page?: number;
        limit?: number;
    }): Promise<ApiResponse>;
    generateReport(pharmacyId: number, query: QueryReportDto): Promise<{
        response: ApiResponse;
        csvString?: string;
    }>;
    downloadImportTemplate(format: 'csv' | 'xlsx'): {
        buffer: Buffer;
        contentType: string;
        filename: string;
    };
    previewBulkImport(pharmacyId: number, fileBuffer: Buffer): Promise<ApiResponse>;
    importBulkInventory(pharmacyId: number, fileBuffer: Buffer, userEmail?: ActorRef): Promise<ApiResponse>;
    exportInventory(pharmacyId: number, query: QueryInventoryDto, format: 'csv' | 'xlsx' | 'pdf' | 'docx'): Promise<{
        buffer: Buffer;
        contentType: string;
        filename: string;
    }>;
    getPackaging(medicineId: number): Promise<ApiResponse>;
    createPackaging(medicineId: number, dto: CreatePackagingDto): Promise<ApiResponse>;
    deletePackaging(packagingId: number): Promise<ApiResponse>;
}
