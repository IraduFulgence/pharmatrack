import { DatabaseService } from '../database/database.service.js';
import type { CreateSaleDto, VerifyPrescriptionDto } from './dto/create-sale.dto.js';
import type { CalculateBillDto } from './dto/calculate-bill.dto.js';
import type { QuerySalesDto } from './dto/query-sales.dto.js';
import type { RefundSaleDto } from './dto/refund-sale.dto.js';
import type { UpdateClaimDto } from './dto/update-claim.dto.js';
import type { RegisterSalePatientDto } from './dto/register-sale-patient.dto.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
import type { ActorRef } from '../common/interfaces/actor-ref.interface.js';
export declare class SalesService {
    private readonly db;
    private readonly logger;
    constructor(db: DatabaseService);
    resolvePharmacyId(user: JwtPayload, requestedPharmacyId?: number): Promise<number>;
    private getPharmacyUserId;
    getSalesDashboard(pharmacyId: number, filter: {
        period?: 'today' | 'week' | 'month' | 'custom';
        startDate?: string;
        endDate?: string;
    }): Promise<ApiResponse>;
    searchMedicinesForPos(pharmacyId: number, query: string): Promise<ApiResponse>;
    searchPatients(pharmacyId: number, query: string, isAdmin?: boolean): Promise<ApiResponse>;
    registerWalkinPatient(pharmacyId: number, dto: RegisterSalePatientDto, userEmail?: ActorRef): Promise<ApiResponse>;
    searchPrescriptions(pharmacyId: number, query?: string): Promise<ApiResponse>;
    private checkPrescription;
    private getPrescriptionOnlyItems;
    verifyPrescription(pharmacyId: number, dto: VerifyPrescriptionDto): Promise<ApiResponse>;
    getInsuranceProviders(pharmacyId?: number): Promise<ApiResponse>;
    calculateBill(pharmacyId: number, dto: CalculateBillDto): Promise<ApiResponse>;
    createSale(pharmacyId: number, dto: CreateSaleDto, userEmail?: ActorRef): Promise<ApiResponse>;
    getSalesHistory(pharmacyId: number, query: QuerySalesDto): Promise<ApiResponse>;
    getReceipt(pharmacyId: number, saleId: number): Promise<ApiResponse>;
    getSaleById(pharmacyId: number, saleId: number): Promise<ApiResponse>;
    refundSale(pharmacyId: number, saleId: number, dto: RefundSaleDto, userEmail?: ActorRef): Promise<ApiResponse>;
    getInsuranceClaims(pharmacyId: number, query: {
        providerId?: number;
        status?: string;
        startDate?: string;
        endDate?: string;
        page?: number;
        limit?: number;
    }): Promise<ApiResponse>;
    updateClaimStatus(pharmacyId: number, claimId: number, dto: UpdateClaimDto, userEmail?: ActorRef): Promise<ApiResponse>;
    getClaimsSummary(pharmacyId: number): Promise<ApiResponse>;
}
