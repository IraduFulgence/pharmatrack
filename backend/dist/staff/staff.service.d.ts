import { DatabaseService } from '../database/database.service.js';
import { MailService } from '../mail/mail.service.js';
import { ActivityLogService } from './activity-log.service.js';
import type { CreateStaffDto } from './dto/create-staff.dto.js';
import type { UpdateStaffDto } from './dto/update-staff.dto.js';
import type { ActivateStaffDto } from './dto/activate-staff.dto.js';
import type { QueryStaffDto } from './dto/query-staff.dto.js';
import type { UpdatePharmacyProfileDto } from './dto/update-pharmacy-profile.dto.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
export declare class StaffService {
    private readonly db;
    private readonly mailService;
    private readonly activityLogger;
    private readonly logger;
    constructor(db: DatabaseService, mailService: MailService, activityLogger: ActivityLogService);
    resolvePharmacyId(user: JwtPayload, requestedPharmacyId?: number): Promise<number>;
    registerStaff(pharmacyId: number, dto: CreateStaffDto, creatorUserId?: number): Promise<ApiResponse>;
    activateAccount(dto: ActivateStaffDto): Promise<ApiResponse>;
    listStaff(pharmacyId: number, query: QueryStaffDto): Promise<ApiResponse>;
    getStaffById(pharmacyId: number, staffId: number): Promise<ApiResponse>;
    updateStaff(pharmacyId: number, staffId: number, dto: UpdateStaffDto, actorUserId?: number): Promise<ApiResponse>;
    toggleStaffStatus(pharmacyId: number, staffId: number, actorUserId?: number): Promise<ApiResponse>;
    reissueActivationCode(pharmacyId: number, staffId: number, actorUserId?: number): Promise<ApiResponse>;
    getStaffSalesReport(pharmacyId: number, query: {
        period?: string;
        staffId?: number;
        startDate?: string;
        endDate?: string;
    }): Promise<ApiResponse>;
    getStaffInventoryOperationsReport(pharmacyId: number, query: {
        staffId?: number;
        type?: string;
        startDate?: string;
        endDate?: string;
    }): Promise<ApiResponse>;
    getMyPersonalReport(pharmacyId: number, pharmacyUserId: number, period?: string): Promise<ApiResponse>;
    getInventoryMonitor(pharmacyId: number): Promise<ApiResponse>;
    updatePharmacyProfile(pharmacyId: number, dto: UpdatePharmacyProfileDto, actorUserId?: number): Promise<ApiResponse>;
}
