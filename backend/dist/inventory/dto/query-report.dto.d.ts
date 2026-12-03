export declare const REPORT_TYPES: readonly ["CURRENT_STOCK", "STOCK_IN", "STOCK_OUT", "LOW_STOCK", "EXPIRED", "NEAR_EXPIRY", "ADJUSTMENT", "VALUATION"];
export type ReportType = typeof REPORT_TYPES[number];
export declare class QueryReportDto {
    reportType: ReportType;
    startDate?: string;
    endDate?: string;
    medicineId?: number;
    batchNumber?: string;
    transactionType?: string;
    exportFormat?: 'json' | 'csv';
}
