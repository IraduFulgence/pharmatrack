import { InsuranceService } from './insurance.service.js';
import { CreatePharmacyInsuranceDto } from './dto/create-pharmacy-insurance.dto.js';
import { UpdatePharmacyInsuranceDto } from './dto/update-pharmacy-insurance.dto.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
export declare class InsuranceController {
    private readonly insuranceService;
    constructor(insuranceService: InsuranceService);
    private resolvePharmacyId;
    private checkPharmacyAccess;
    getAll(user: JwtPayload, pharmacyId: number): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    getAvailable(user: JwtPayload, pharmacyId: number): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    create(user: JwtPayload, pharmacyId: number, dto: CreatePharmacyInsuranceDto): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
    updateStatus(user: JwtPayload, pharmacyId: number, id: number, dto: UpdatePharmacyInsuranceDto): Promise<import("../common/interfaces/api-response.interface.js").ApiResponse<any>>;
}
