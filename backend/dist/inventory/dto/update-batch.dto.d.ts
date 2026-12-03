export declare const BATCH_STATUSES: readonly ["ACTIVE", "EXPIRED", "DEPLETED", "DISCARDED"];
export type BatchStatus = typeof BATCH_STATUSES[number];
export declare class UpdateBatchDto {
    purchasePrice?: number;
    sellingPrice?: number;
    unitPrice?: number;
    reorderLevel?: number;
    status?: BatchStatus;
    batchNumber?: string;
    expiryDate?: string;
}
