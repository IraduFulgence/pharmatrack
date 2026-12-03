import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
import { SalesOfficerService } from './sales-officer.service.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
export declare class SalesOfficerController {
    private readonly service;
    constructor(service: SalesOfficerService);
    private checkOfficerAccess;
    getInventory(user: JwtPayload, id: number): Promise<ApiResponse>;
    getSales(user: JwtPayload, id: number): Promise<ApiResponse>;
    getAssignments(user: JwtPayload, id: number): Promise<ApiResponse>;
}
