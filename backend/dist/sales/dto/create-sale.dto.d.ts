export declare const PAYMENT_CATEGORIES: readonly ["PRIVATE", "INSURANCE"];
export type PaymentCategory = typeof PAYMENT_CATEGORIES[number];
export declare const PAYMENT_METHODS: readonly ["CASH", "MOBILE_MONEY", "CARD", "BANK_TRANSFER"];
export type PaymentMethod = typeof PAYMENT_METHODS[number];
export declare class SaleItemDto {
    inventoryId: number;
    quantity: number;
    isInsuranceCovered?: boolean;
    customCoveragePercentage?: number;
    packagingName?: string;
    packageQuantity?: number;
    unitsPerPackage?: number;
}
export declare class CreateSaleDto {
    paymentCategory: PaymentCategory;
    paymentMethod: PaymentMethod;
    items: SaleItemDto[];
    amountPaid?: number;
    patientId?: number;
    customerName?: string;
    customerPhone?: string;
    prescriptionId?: number;
    prescriptionReference?: string;
    marketplaceOrderId?: number;
    providerId?: number;
    insuranceCardNumber?: string;
    discountAmount?: number;
    paymentReference?: string;
    notes?: string;
}
export declare class VerifyPrescriptionDto {
    prescriptionReference: string;
    patientId?: number;
    items: SaleItemDto[];
}
