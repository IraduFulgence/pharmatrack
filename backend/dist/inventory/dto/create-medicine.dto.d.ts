export declare class CreateMedicineDto {
    medicineName: string;
    genericName?: string;
    brandName?: string;
    strength?: string;
    dosageForm?: string;
    description?: string;
    requiresPrescription?: boolean;
    categoryId?: number | null;
    indications?: string[];
    minAgeYears?: number | null;
    maxAgeYears?: number | null;
    dosageNotes?: string | null;
}
