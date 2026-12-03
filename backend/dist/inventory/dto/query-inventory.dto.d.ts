export declare class QueryInventoryDto {
    search?: string;
    page?: number;
    limit?: number;
    dosageForm?: string;
    requiresPrescription?: boolean;
    stockStatus?: 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'EXPIRED';
    expiryStatus?: 'ALL' | 'VALID' | 'EXPIRING_30' | 'EXPIRING_60' | 'EXPIRING_90' | 'EXPIRED';
    sortBy?: 'name' | 'quantity' | 'expiry' | 'created_at' | 'unit_price';
    sortOrder?: 'ASC' | 'DESC';
}
