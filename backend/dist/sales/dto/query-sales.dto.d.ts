export declare class QuerySalesDto {
    search?: string;
    startDate?: string;
    endDate?: string;
    paymentCategory?: 'ALL' | 'PRIVATE' | 'INSURANCE';
    paymentStatus?: 'ALL' | 'PAID' | 'PARTIAL' | 'PENDING' | 'REFUNDED' | 'CANCELLED';
    providerId?: number;
    page?: number;
    limit?: number;
    sortBy?: 'created_at' | 'total_amount' | 'receipt_number';
    sortOrder?: 'ASC' | 'DESC';
}
