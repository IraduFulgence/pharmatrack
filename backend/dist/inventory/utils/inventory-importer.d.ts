export interface ImportRowData {
    rowNumber: number;
    medicineName: string;
    genericName?: string;
    brandName?: string;
    strength?: string;
    dosageForm?: string;
    packagingUnit?: string;
    unitsPerPackage?: number;
    batchNumber: string;
    quantity: number;
    purchasePrice: number;
    sellingPrice: number;
    expiryDate: string;
    isValid: boolean;
    errors: string[];
}
export interface ImportPreviewResult {
    totalRows: number;
    validRows: number;
    invalidRows: number;
    preview: ImportRowData[];
}
export declare const TEMPLATE_COLUMNS: string[];
export declare const SAMPLE_DATA: {
    'Medicine name': string;
    'Generic name': string;
    'Brand name': string;
    Strength: string;
    'Dosage form': string;
    'Packaging unit': string;
    'Units per package': number;
    'Batch number': string;
    Quantity: number;
    'Purchase price': number;
    'Selling price': number;
    'Expiry date': string;
}[];
export declare function generateTemplate(format: 'csv' | 'xlsx'): Buffer;
export declare function parseAndValidateFile(buffer: Buffer, existingBatches?: Set<string>): ImportPreviewResult;
