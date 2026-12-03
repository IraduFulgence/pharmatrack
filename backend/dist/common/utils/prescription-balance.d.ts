export declare const dispensedUnitsSql: (prescriptionIdExpr: string, medicineIdExpr: string) => string;
export declare const SYNC_PRESCRIPTION_STATUS_SQL: string;
export interface Queryable {
    query: (sql: string, params?: unknown[]) => Promise<{
        rows: any[];
    }>;
}
export interface PrescribedMedicineBalance {
    medicineId: number;
    medicineName: string;
    strength: string | null;
    prescribed: number;
    dispensed: number;
    reserved: number;
    remaining: number;
}
export declare function getPrescriptionBalance(db: Queryable, prescriptionId: number, openOrders?: {
    patientId: number;
    reference: string;
    excludeOrderId?: number | null;
}): Promise<PrescribedMedicineBalance[]>;
export declare function prescriptionQuantityProblems(balance: PrescribedMedicineBalance[], wanted: Array<{
    medicineId: number;
    medicineName: string;
    quantity: number;
}>): string[];
