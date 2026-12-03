export declare const toList: ({ value }: {
    value: unknown;
}) => unknown;
export declare class CatalogueMedicineDto {
    medicineName: string;
    genericName?: string | null;
    brandName?: string | null;
    strength?: string | null;
    dosageForm?: string | null;
    description?: string | null;
    categoryId?: number | null;
    indications?: string[];
    minAgeYears?: number | null;
    maxAgeYears?: number | null;
    dosageNotes?: string | null;
    requiresPrescription?: boolean;
}
declare const UpdateCatalogueMedicineDto_base: import("@nestjs/common").Type<Partial<CatalogueMedicineDto>>;
export declare class UpdateCatalogueMedicineDto extends UpdateCatalogueMedicineDto_base {
}
export declare class CreateCategoryDto {
    categoryName: string;
    description?: string;
}
export {};
