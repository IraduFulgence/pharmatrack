import { DatabaseService } from '../database/database.service.js';
import type { CreatePharmacyInsuranceDto } from './dto/create-pharmacy-insurance.dto.js';
import type { UpdatePharmacyInsuranceDto } from './dto/update-pharmacy-insurance.dto.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
export declare class InsuranceService {
    private readonly db;
    private readonly logger;
    constructor(db: DatabaseService);
    private ensureTableExists;
    getInsurances(pharmacyId: number): Promise<ApiResponse>;
    getAvailableProviders(pharmacyId: number): Promise<ApiResponse>;
    createInsurance(pharmacyId: number, dto: CreatePharmacyInsuranceDto): Promise<ApiResponse>;
    updateInsurance(pharmacyId: number, id: number, dto: UpdatePharmacyInsuranceDto): Promise<ApiResponse>;
    toggleInsurance(pharmacyId: number, id: number, isActive: boolean): Promise<ApiResponse>;
}
