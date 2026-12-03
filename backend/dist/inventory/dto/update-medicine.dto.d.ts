export declare class UpdateMedicineDto {
    medicine_name?: string;
    generic_name?: string;
    brand_name?: string;
    strength?: string;
    dosage_form?: string;
    description?: string;
    requires_prescription?: boolean;
    category_id?: number | null;
    indications?: string[];
    min_age_years?: number | null;
    max_age_years?: number | null;
    dosage_notes?: string | null;
}
