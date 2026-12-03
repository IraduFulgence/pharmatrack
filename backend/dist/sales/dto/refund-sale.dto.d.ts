export declare class RefundItemDto {
    saleItemId: number;
    quantity: number;
    restoreToInventory: boolean;
}
export declare class RefundSaleDto {
    reason: string;
    items?: RefundItemDto[];
    refundAmount?: number;
    refundMethod?: string;
    notes?: string;
}
