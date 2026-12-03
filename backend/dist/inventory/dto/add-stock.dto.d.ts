export declare class AddStockDto {
    medicineId: number;
    batchNumber: string;
    quantityReceived: number;
    purchasePrice?: number;
    sellingPrice?: number;
    unitPrice?: number;
    expiryDate: string;
    reorderLevel?: number;
    notes?: string;
}
