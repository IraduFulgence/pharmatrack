export declare const PACKAGING_UNITS: readonly ["Unit", "Tablet", "Capsule", "Carton", "Box", "Bottle", "Packet", "Sachet", "Gallon", "Litre", "Millilitre", "Kilogram", "Gram"];
export type PackagingUnit = typeof PACKAGING_UNITS[number];
export declare class CreatePackagingDto {
    medicineId: number;
    packageName: string;
    packageUnit: PackagingUnit;
    unitsPerPackage: number;
    pricePerPackage?: number;
    isDefault?: boolean;
}
