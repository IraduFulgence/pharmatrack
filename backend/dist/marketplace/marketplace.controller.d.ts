import { MarketplaceService } from './marketplace.service.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
export declare class MarketplaceController {
    private readonly marketplaceService;
    constructor(marketplaceService: MarketplaceService);
    getMedicines(q?: string, limit?: string, offset?: string): Promise<{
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
    lookupPrescription(user: JwtPayload, reference: string): Promise<{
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
    searchMedicines(name: string): Promise<{
        success: boolean;
        message: string;
        data: {
            medicine: any;
            pharmacies: any[];
        }[];
    }>;
    getMedicinePharmacies(medicineId: number): Promise<{
        success: boolean;
        message: string;
        data: {
            medicine: any;
            pharmacies: any[];
            pharmacy_count: number;
        };
    }>;
    getMedicineDetails(medicineId: number): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    getNearbyPharmacies(latitude: string, longitude: string, medicineId?: string): Promise<{
        success: boolean;
        message: string;
        count: number;
        pharmacies: any[];
    }>;
    getPharmacyMedicines(pharmacyId: number): Promise<{
        success: boolean;
        message: string;
        data: {
            pharmacy: any;
            medicines: any[];
            medicine_count: number;
        };
    }>;
    addCartItem(user: JwtPayload, body: {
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
    getCart(user: JwtPayload): Promise<{
        success: boolean;
        message: string;
        data: {
            cart: any;
            items: any[];
            item_count: number;
            total: number;
        };
    }>;
    updateCartItem(user: JwtPayload, itemId: number, body: {
        quantity: number;
    }): Promise<{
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
    removeCartItem(user: JwtPayload, itemId: number): Promise<{
        success: boolean;
        message: string;
        data: {
            removed_item: any;
            remaining_item_count: number;
            pharmacy_selection_cleared: boolean;
        };
    }>;
    createOrder(user: JwtPayload, body: {
        paymentMethod: 'CASH_ON_COLLECTION' | 'MOBILE_MONEY';
        mobileMoneyProvider?: 'MTN_MOMO' | 'AIRTEL_MONEY';
        paymentPhoneNumber?: string;
        prescriptionReference?: string;
        forPatientId?: number | string;
    }, prescription?: Express.Multer.File): Promise<{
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
    getPatientOrders(user: JwtPayload): Promise<{
        success: boolean;
        message: string;
        data: any[];
        order_count: number;
    }>;
    getPatientOrder(user: JwtPayload, orderId: number): Promise<{
        success: boolean;
        message: string;
        data: {
            order: any;
            items: any[];
            item_count: number;
        };
    }>;
    cancelPatientOrder(user: JwtPayload, orderId: number): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
}
