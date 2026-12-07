import { DatabaseService } from '../database/database.service.js';
import { PatientsService } from '../patients/patients.service.js';
import { UploadService } from '../upload/upload.service.js';
import { CacheService } from '../cache/cache.service.js';
type PaymentMethod = 'CASH_ON_COLLECTION' | 'MOBILE_MONEY';
type MobileMoneyProvider = 'MTN_MOMO' | 'AIRTEL_MONEY';
export declare class MarketplaceService {
    private readonly databaseService;
    private readonly patientsService;
    private readonly uploadService;
    private readonly cache?;
    constructor(databaseService: DatabaseService, patientsService: PatientsService, uploadService: UploadService, cache?: CacheService | undefined);
    private cached;
    private validatePositiveInteger;
    private lockPatientCart;
    private getAvailableStock;
    getMedicines(search?: string, limitInput?: string, offsetInput?: string): Promise<{
        success: boolean;
        message: string;
        data: any[];
        pagination: {
            total: number;
            limit: number;
            offset: number;
            hasMore: boolean;
        };
    }>;
    private loadMedicinesPage;
    getMedicineDetails(medicineId: number): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    private loadMedicineDetails;
    getMedicinePharmacies(medicineId: number): Promise<{
        success: boolean;
        message: string;
        data: {
            medicine: any;
            pharmacies: any[];
            pharmacy_count: number;
        };
    }>;
    private loadMedicinePharmacies;
    getPharmacyMedicines(pharmacyId: number): Promise<{
        success: boolean;
        message: string;
        data: {
            pharmacy: any;
            medicines: any[];
            medicine_count: number;
        };
    }>;
    private loadPharmacyMedicines;
    searchMedicines(name: string): Promise<{
        success: boolean;
        message: string;
        data: {
            medicine: any;
            pharmacies: any[];
        }[];
    }>;
    getNearbyPharmacies(latitude: string, longitude: string, medicineId?: string): Promise<{
        success: boolean;
        message: string;
        count: number;
        pharmacies: any[];
    }>;
    addCartItem(patientIdInput: number, input: {
        pharmacyId: number;
        medicineId: number;
        quantity: number;
    }): Promise<{
        success: boolean;
        message: string;
        data: {
            cart_id: number;
            pharmacy_id: number;
            medicine_id: number;
            quantity: number;
            available_quantity: number;
            unit_price: any;
        };
    }>;
    getCart(patientIdInput: number): Promise<{
        success: boolean;
        message: string;
        data: {
            cart: any;
            items: any[];
            item_count: number;
            total: number;
        };
    }>;
    updateCartItem(patientIdInput: number, itemIdInput: number, quantityInput: number): Promise<{
        success: boolean;
        message: string;
        data: {
            item_id: number;
            medicine_id: number;
            quantity: number;
            unit_price: any;
            available_quantity: number;
        };
    }>;
    removeCartItem(patientIdInput: number, itemIdInput: number): Promise<{
        success: boolean;
        message: string;
        data: {
            removed_item: any;
            remaining_item_count: number;
            pharmacy_selection_cleared: boolean;
        };
    }>;
    private assertProfileComplete;
    createOrder(patientIdInput: number, input: {
        paymentMethod: PaymentMethod;
        mobileMoneyProvider?: MobileMoneyProvider;
        paymentPhoneNumber?: string;
        prescriptionReference?: string;
        forPatientId?: number | string | null;
    }, prescriptionFile?: Express.Multer.File, placedByInput?: number): Promise<{
        success: boolean;
        message: string;
        data: {
            order: any;
            items: {
                medicineId: number;
                medicineName: string;
                quantity: number;
                unitPrice: number;
                subtotal: number;
            }[];
            item_count: number;
            total: number;
            payment_message: string;
        };
    }>;
    private assertCanOrderFor;
    private checkOrderPrescription;
    lookupPrescription(patientIdInput: number, referenceInput: string): Promise<{
        success: boolean;
        message: string;
        data: {
            prescription: {
                prescription_id: number;
                prescription_reference: any;
                status: string;
                issued_date: any;
                usable: boolean;
                problem: string | null;
                patient_id: number;
                patient_name: any;
                for_family_member: boolean;
            };
            items: any[];
        };
    }>;
    getPatientOrders(patientIdInput: number): Promise<{
        success: boolean;
        message: string;
        data: any[];
        order_count: number;
    }>;
    getPatientOrder(patientIdInput: number, orderIdInput: number): Promise<{
        success: boolean;
        message: string;
        data: {
            order: any;
            items: any[];
            item_count: number;
        };
    }>;
    cancelPatientOrder(patientIdInput: number, orderIdInput: number): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
}
export {};
