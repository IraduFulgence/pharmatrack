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
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { Type } from 'class-transformer';
import { toList } from '../../medicine-catalogue/dto/catalogue.dto.js';
export class CreateMedicineDto {
    medicineName;
    genericName;
    brandName;
    strength;
    dosageForm;
    description;
    requiresPrescription;
    categoryId;
    indications;
    minAgeYears;
    maxAgeYears;
    dosageNotes;
}
__decorate([
    ApiProperty({ example: 'Amoxicillin 500mg Capsules', description: 'Complete name of medicine' }),
    IsNotEmpty({ message: 'Medicine name is required.' }),
    IsString({ message: 'Medicine name must be a string.' }),
    __metadata("design:type", String)
], CreateMedicineDto.prototype, "medicineName", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Amoxicillin', description: 'Generic / INN name' }),
    IsOptional(),
    IsString({ message: 'Generic name must be a string.' }),
    __metadata("design:type", String)
], CreateMedicineDto.prototype, "genericName", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Amoxil', description: 'Brand or trade name' }),
    IsOptional(),
    IsString({ message: 'Brand name must be a string.' }),
    __metadata("design:type", String)
], CreateMedicineDto.prototype, "brandName", void 0);
__decorate([
    ApiPropertyOptional({ example: '500mg', description: 'Strength of formulation' }),
    IsOptional(),
    IsString({ message: 'Strength must be a string.' }),
    __metadata("design:type", String)
], CreateMedicineDto.prototype, "strength", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Capsule', description: 'Dosage form (e.g. Tablet, Syrup, Injection)' }),
    IsOptional(),
    IsString({ message: 'Dosage form must be a string.' }),
    __metadata("design:type", String)
], CreateMedicineDto.prototype, "dosageForm", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Broad-spectrum antibiotic for bacterial infections.' }),
    IsOptional(),
    IsString({ message: 'Description must be a string.' }),
    __metadata("design:type", String)
], CreateMedicineDto.prototype, "description", void 0);
__decorate([
    ApiPropertyOptional({ example: true, description: 'Whether this medicine requires a prescription' }),
    IsOptional(),
    Transform(({ value }) => value === true || value === 'true'),
    IsBoolean({ message: 'requiresPrescription must be a boolean.' }),
    __metadata("design:type", Boolean)
], CreateMedicineDto.prototype, "requiresPrescription", void 0);
__decorate([
    ApiPropertyOptional({ example: 1, description: 'Category (medicine_categories.category_id), e.g. Painkillers; null clears it' }),
    IsOptional(),
    ValidateIf((_, v) => v !== null && v !== ''),
    Type(() => Number),
    IsInt({ message: 'Category must be chosen from the list.' }),
    Min(1),
    __metadata("design:type", Object)
], CreateMedicineDto.prototype, "categoryId", void 0);
__decorate([
    ApiPropertyOptional({ example: ['Fever', 'Headache'], description: 'Tags: what the medicine treats. Patients search by these.' }),
    IsOptional(),
    Transform(toList),
    IsArray(),
    ArrayMaxSize(20, { message: 'Add at most 20 tags.' }),
    IsString({ each: true }),
    MaxLength(100, { each: true, message: 'Each tag can be at most 100 characters.' }),
    __metadata("design:type", Array)
], CreateMedicineDto.prototype, "indications", void 0);
__decorate([
    ApiPropertyOptional({ example: 12, description: 'Youngest age (years) it may be given to; null = no limit' }),
    IsOptional(),
    ValidateIf((_, v) => v !== null && v !== ''),
    Type(() => Number),
    IsInt({ message: 'Minimum age must be a whole number of years.' }),
    Min(0),
    Max(130),
    __metadata("design:type", Object)
], CreateMedicineDto.prototype, "minAgeYears", void 0);
__decorate([
    ApiPropertyOptional({ example: 65, description: 'Oldest age (years) it may be given to; null = no limit' }),
    IsOptional(),
    ValidateIf((_, v) => v !== null && v !== ''),
    Type(() => Number),
    IsInt({ message: 'Maximum age must be a whole number of years.' }),
    Min(0),
    Max(130),
    __metadata("design:type", Object)
], CreateMedicineDto.prototype, "maxAgeYears", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Adults: 1-2 tablets every 4-6 hours, at most 8 a day.' }),
    IsOptional(),
    IsString({ message: 'Dosage notes must be text.' }),
    MaxLength(2000),
    __metadata("design:type", Object)
], CreateMedicineDto.prototype, "dosageNotes", void 0);
//# sourceMappingURL=create-medicine.dto.js.map