import type { Response } from 'express';
import { PharmacyMarketplaceService } from './pharmacy-marketplace.service.js';
import { UploadService } from '../upload/upload.service.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
export declare class PharmacyMarketplaceController {
    private readonly marketplaceService;
    private readonly uploadService;
    constructor(marketplaceService: PharmacyMarketplaceService, uploadService: UploadService);
    getOrders(user: JwtPayload, status?: string): Promise<{
        success: boolean;
        message: string;
        data: any[];
        order_count: number;
    }>;
    getOrder(user: JwtPayload, orderId: number): Promise<{
        success: boolean;
        message: string;
        data: {
            order: any;
            items: any[];
            item_count: number;
            all_items_in_stock: boolean;
        };
    }>;
    getOrderPrescriptionImage(user: JwtPayload, orderId: number, res: Response): Promise<void>;
    acceptOrder(user: JwtPayload, orderId: number): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    rejectOrder(user: JwtPayload, orderId: number, body: {
        reason: string;
    }): Promise<{
        success: boolean;
        message: string;
        rejection_reason: string;
        data: any;
    }>;
    updateOrderStatus(user: JwtPayload, orderId: number, body: {
        status: 'READY_FOR_COLLECTION' | 'COMPLETED';
    }): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    confirmOrderStock(user: JwtPayload, orderId: number): Promise<{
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
    getMedicines(user: JwtPayload): Promise<{
        success: boolean;
        message: string;
        data: {
            pharmacy: any;
            medicines: any[];
            medicine_count: number;
        };
    }>;
    updateAvailability(user: JwtPayload, medicineId: number, body: {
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
    getMedicinePrice(user: JwtPayload, medicineId: number): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    updateMedicinePrice(user: JwtPayload, medicineId: number, body: {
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
