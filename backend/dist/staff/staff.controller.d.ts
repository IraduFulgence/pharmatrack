import { StaffService } from './staff.service.js';
import { ActivityLogService } from './activity-log.service.js';
import { CreateStaffDto } from './dto/create-staff.dto.js';
import { UpdateStaffDto } from './dto/update-staff.dto.js';
import { ActivateStaffDto } from './dto/activate-staff.dto.js';
import { QueryStaffDto } from './dto/query-staff.dto.js';
import { QueryActivityDto } from './dto/query-activity.dto.js';
import { UpdatePharmacyProfileDto } from './dto/update-pharmacy-profile.dto.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
export declare class StaffController {
    private readonly staffService;
    private readonly activityLogService;
    constructor(staffService: StaffService, activityLogService: ActivityLogService);
    activateAccount(dto: ActivateStaffDto): Promise<ApiResponse>;
    registerStaff(user: JwtPayload, dto: CreateStaffDto, pharmacyId?: string): Promise<ApiResponse>;
    listStaff(user: JwtPayload, query: QueryStaffDto, pharmacyId?: string): Promise<ApiResponse>;
    getStaffById(user: JwtPayload, id: number, pharmacyId?: string): Promise<ApiResponse>;
    updateStaff(user: JwtPayload, id: number, dto: UpdateStaffDto, pharmacyId?: string): Promise<ApiResponse>;
    toggleStaffStatus(user: JwtPayload, id: number, pharmacyId?: string): Promise<ApiResponse>;
    reissueActivationCode(user: JwtPayload, id: number, pharmacyId?: string): Promise<ApiResponse>;
    getPharmacyActivities(user: JwtPayload, query: QueryActivityDto, pharmacyId?: string): Promise<ApiResponse>;
    getStaffActivity(user: JwtPayload, id: number, query: QueryActivityDto, pharmacyId?: string): Promise<ApiResponse>;
    getStaffSalesReport(user: JwtPayload, period?: string, staffId?: string, startDate?: string, endDate?: string, pharmacyId?: string): Promise<ApiResponse>;
    getStaffInventoryOperationsReport(user: JwtPayload, staffId?: string, type?: string, startDate?: string, endDate?: string, pharmacyId?: string): Promise<ApiResponse>;
    updatePharmacyProfile(user: JwtPayload, dto: UpdatePharmacyProfileDto, pharmacyId?: string): Promise<ApiResponse>;
    getMyPersonalReport(user: JwtPayload, period?: string): Promise<ApiResponse>;
    getInventoryMonitor(user: JwtPayload, pharmacyId?: string): Promise<ApiResponse>;
}
