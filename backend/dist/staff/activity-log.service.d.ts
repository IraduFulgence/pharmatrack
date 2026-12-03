import { DatabaseService } from '../database/database.service.js';
export declare class ActivityLogService {
    private readonly db;
    private readonly logger;
    constructor(db: DatabaseService);
    log(pharmacyId: number, pharmacyUserId: number | null, action: string, targetType?: string, targetId?: number, details?: any): Promise<void>;
    getLogs(pharmacyId: number, query: {
        staffId?: number;
        action?: string;
        startDate?: string;
        endDate?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        success: boolean;
        message: string;
        data: {
            logs: any[];
            pagination: {
                total: number;
                page: number;
                limit: number;
                totalPages: number;
            };
        };
    }>;
}
