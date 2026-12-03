import { SaleItemDto } from './create-sale.dto.js';
import type { PaymentCategory } from './create-sale.dto.js';
export declare class CalculateBillDto {
    paymentCategory: PaymentCategory;
    items: SaleItemDto[];
    providerId?: number;
    globalCoveragePercentage?: number;
    discountAmount?: number;
}
