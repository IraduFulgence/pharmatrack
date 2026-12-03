var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min, } from 'class-validator';
import { Type } from 'class-transformer';
export const PACKAGING_UNITS = [
    'Unit',
    'Tablet',
    'Capsule',
    'Carton',
    'Box',
    'Bottle',
    'Packet',
    'Sachet',
    'Gallon',
    'Litre',
    'Millilitre',
    'Kilogram',
    'Gram',
];
export class CreatePackagingDto {
    medicineId;
    packageName;
    packageUnit;
    unitsPerPackage;
    pricePerPackage;
    isDefault;
}
__decorate([
    ApiProperty({ example: 1, description: 'Medicine ID' }),
    Type(() => Number),
    IsInt({ message: 'medicineId must be an integer.' }),
    Min(1, { message: 'medicineId must be positive.' }),
    __metadata("design:type", Number)
], CreatePackagingDto.prototype, "medicineId", void 0);
__decorate([
    ApiProperty({ example: 'Box of 20 Tablets', description: 'Package label/name' }),
    IsNotEmpty({ message: 'Package name is required.' }),
    IsString({ message: 'Package name must be a string.' }),
    __metadata("design:type", String)
], CreatePackagingDto.prototype, "packageName", void 0);
__decorate([
    ApiProperty({ example: 'Box', enum: PACKAGING_UNITS, description: 'Package unit type' }),
    IsNotEmpty({ message: 'Package unit is required.' }),
    IsIn(PACKAGING_UNITS, {
        message: `Package unit must be one of: ${PACKAGING_UNITS.join(', ')}.`,
    }),
    __metadata("design:type", String)
], CreatePackagingDto.prototype, "packageUnit", void 0);
__decorate([
    ApiProperty({ example: 20, description: 'Conversion factor: number of base units per package' }),
    Type(() => Number),
    IsInt({ message: 'unitsPerPackage must be an integer.' }),
    Min(1, { message: 'unitsPerPackage must be at least 1.' }),
    __metadata("design:type", Number)
], CreatePackagingDto.prototype, "unitsPerPackage", void 0);
__decorate([
    ApiPropertyOptional({ example: 350.0, description: 'Custom package selling price (optional)' }),
    IsOptional(),
    Type(() => Number),
    IsNumber({}, { message: 'pricePerPackage must be a valid number.' }),
    Min(0, { message: 'pricePerPackage cannot be negative.' }),
    __metadata("design:type", Number)
], CreatePackagingDto.prototype, "pricePerPackage", void 0);
__decorate([
    ApiPropertyOptional({ example: false, description: 'Whether this is the default packaging' }),
    IsOptional(),
    IsBoolean({ message: 'isDefault must be a boolean.' }),
    __metadata("design:type", Boolean)
], CreatePackagingDto.prototype, "isDefault", void 0);
//# sourceMappingURL=create-packaging.dto.js.map