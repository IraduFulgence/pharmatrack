import { DatabaseService } from '../database/database.service.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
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
    Total: any;
    batch: any;
    stock: $;
}
