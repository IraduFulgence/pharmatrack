export declare const ADJUSTMENT_TYPES: readonly ["INCREASE", "DECREASE", "DAMAGED", "EXPIRED", "LOST", "PHYSICAL_COUNT"];
export type AdjustmentType = typeof ADJUSTMENT_TYPES[number];
export declare class StockAdjustmentDto {
    inventoryId: number;
    adjustmentType: AdjustmentType;
    quantity: number;
    reason: string;
    notes?: string;
}
