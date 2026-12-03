import { DatabaseService } from '../database/database.service.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
export declare class SalesOfficerService {
    private readonly db;
    constructor(db: DatabaseService);
    private getPharmacyId;
    getInventory(salesOfficerId: number): Promise<ApiResponse>;
    getSales(salesOfficerId: number): Promise<ApiResponse>;
    getAssignments(salesOfficerId: number): Promise<ApiResponse>;
}
