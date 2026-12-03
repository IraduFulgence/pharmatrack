import { DatabaseService } from '../database/database.service.js';
export declare class PharmacyMarketplaceService {
    private readonly databaseService;
    constructor(databaseService: DatabaseService);
    private validatePositiveInteger;
    private validatePrice;
    private validateOrderStatus;
    private verifyPharmacy;
    private getOwnedOrder;
    getOrders(pharmacyIdInput: number, statusInput?: string): Promise<{
        success: boolean;
        message: string;
        data: any[];
        order_count: number;
    }>;
    getOrder(pharmacyIdInput: number, orderIdInput: number): Promise<{
        success: boolean;
        message: string;
        data: {
            order: any;
            items: any[];
            item_count: number;
            all_items_in_stock: boolean;
        };
    }>;
    getOrderPrescriptionImagePath(pharmacyIdInput: number, orderIdInput: number): Promise<string | null>;
    assertPharmacyStocksMedicine(pharmacyIdInput: number, medicineIdInput: number): Promise<void>;
    acceptOrder(pharmacyIdInput: number, orderIdInput: number): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    rejectOrder(pharmacyIdInput: number, orderIdInput: number, input: {
        reason: string;
    }): Promise<{
        success: boolean;
        message: string;
        rejection_reason: string;
        data: any;
    }>;
    updateOrderStatus(pharmacyIdInput: number, orderIdInput: number, input: {
        status: 'READY_FOR_COLLECTION' | 'COMPLETED';
    }): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    confirmOrderStock(pharmacyIdInput: number, orderIdInput: number): Promise<{
        success: boolean;
        message: string;
        data: {
            order_id: number;
            pharmacy_id: number;
            all_items_available: boolean;
            items: {
                medicine_id: number;
                medicine_name: any;
                requested_quantity: number;
                available_quantity: number;
                available: boolean;
            }[];
        };
    }>;
    getMedicines(pharmacyIdInput: number): Promise<{
        success: boolean;
        message: string;
        data: {
            pharmacy: any;
            medicines: any[];
            medicine_count: number;
        };
    }>;
    updateAvailability(pharmacyIdInput: number, medicineIdInput: number, input: {
        available: boolean;
    }): Promise<{
        success: boolean;
        message: string;
        data: {
            pharmacy_id: number;
            medicine_id: number;
            medicine_name: any;
            available: boolean;
            updated_batch_count: number;
        };
    }>;
    getMedicinePrice(pharmacyIdInput: number, medicineIdInput: number): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    updateMedicinePrice(pharmacyIdInput: number, medicineIdInput: number, input: {
        price: number;
    }): Promise<{
        success: boolean;
        message: string;
        data: {
            pharmacy_id: number;
            medicine_id: number;
            medicine_name: any;
            selling_price: number;
            updated_batch_count: number;
        };
    }>;
}
