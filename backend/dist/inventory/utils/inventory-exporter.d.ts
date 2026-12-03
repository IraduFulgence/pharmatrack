export interface InventoryExportItem {
    medicineName: string;
    genericName?: string;
    brandName?: string;
    strength?: string;
    dosageForm?: string;
    batchNumber: string;
    quantityAvailable: number;
    purchasePrice?: number;
    sellingPrice: number;
    reorderLevel: number;
    expiryDate: string;
    status: string;
}
export interface ExportMetadata {
    pharmacyName: string;
    tin?: string;
    email?: string;
    phoneNumber?: string;
    generatedAt: string;
    filterSummary?: string;
}
export declare class InventoryExporter {
    static toCsv(items: InventoryExportItem[]): Buffer;
    static toExcel(items: InventoryExportItem[], meta?: ExportMetadata): Buffer;
    static toPdf(items: InventoryExportItem[], meta: ExportMetadata): Promise<Buffer>;
    static toWord(items: InventoryExportItem[], meta: ExportMetadata): Promise<Buffer>;
}
