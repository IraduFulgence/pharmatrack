var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateIf, } from 'class-validator';
const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);
export const toList = ({ value }) => {
    const parts = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[;,\n]/) : value;
    if (!Array.isArray(parts))
        return parts;
    const seen = new Set();
    return parts
        .map((p) => String(p).trim().replace(/\s+/g, ' '))
        .filter((p) => p && !seen.has(p.toLowerCase()) && seen.add(p.toLowerCase()));
};
export class CatalogueMedicineDto {
    medicineName;
    genericName;
    brandName;
    strength;
    dosageForm;
    description;
    categoryId;
    indications;
    minAgeYears;
    maxAgeYears;
    dosageNotes;
    requiresPrescription;
}
__decorate([
    ApiProperty({ example: 'Paracetamol 500mg Tablets' }),
    Transform(trim),
    IsNotEmpty({ message: 'Medicine name is required.' }),
    IsString(),
    MaxLength(200),
    __metadata("design:type", String)
], CatalogueMedicineDto.prototype, "medicineName", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Paracetamol' }),
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(200),
    __metadata("design:type", Object)
], CatalogueMedicineDto.prototype, "genericName", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Panadol' }),
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(200),
    __metadata("design:type", Object)
], CatalogueMedicineDto.prototype, "brandName", void 0);
__decorate([
    ApiPropertyOptional({ example: '500mg' }),
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(100),
    __metadata("design:type", Object)
], CatalogueMedicineDto.prototype, "strength", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Tablet' }),
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(100),
    __metadata("design:type", Object)
], CatalogueMedicineDto.prototype, "dosageForm", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Relieves mild to moderate pain and reduces fever.' }),
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(2000),
    __metadata("design:type", Object)
], CatalogueMedicineDto.prototype, "description", void 0);
__decorate([
    ApiPropertyOptional({ example: 1, description: 'medicine_categories.category_id (e.g. Painkillers)' }),
    IsOptional(),
    ValidateIf((_, v) => v !== null),
    Type(() => Number),
    IsInt({ message: 'Category must be chosen from the list.' }),
    Min(1),
    __metadata("design:type", Object)
], CatalogueMedicineDto.prototype, "categoryId", void 0);
__decorate([
    ApiPropertyOptional({ example: ['Fever', 'Headache'], description: 'What the medicine treats' }),
    IsOptional(),
    Transform(toList),
    IsArray(),
    ArrayMaxSize(20, { message: 'Add at most 20 conditions it treats.' }),
    IsString({ each: true }),
    MaxLength(100, { each: true, message: 'Each condition can be at most 100 characters.' }),
    __metadata("design:type", Array)
], CatalogueMedicineDto.prototype, "indications", void 0);
__decorate([
    ApiPropertyOptional({ example: 12, description: 'Youngest age (years) it may be given to; null = no limit' }),
    IsOptional(),
    ValidateIf((_, v) => v !== null),
    Type(() => Number),
    IsInt({ message: 'Minimum age must be a whole number of years.' }),
    Min(0),
    Max(130),
    __metadata("design:type", Object)
], CatalogueMedicineDto.prototype, "minAgeYears", void 0);
__decorate([
    ApiPropertyOptional({ example: null, description: 'Oldest age (years) it may be given to; null = no limit' }),
    IsOptional(),
    ValidateIf((_, v) => v !== null),
    Type(() => Number),
    IsInt({ message: 'Maximum age must be a whole number of years.' }),
    Min(0),
    Max(130),
    __metadata("design:type", Object)
], CatalogueMedicineDto.prototype, "maxAgeYears", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Adults and children over 12: 1-2 tablets every 4-6 hours, max 8 a day.' }),
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(2000),
    __metadata("design:type", Object)
], CatalogueMedicineDto.prototype, "dosageNotes", void 0);
__decorate([
    ApiPropertyOptional({ example: false }),
    IsOptional(),
    Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value)),
    IsBoolean(),
    __metadata("design:type", Boolean)
], CatalogueMedicineDto.prototype, "requiresPrescription", void 0);
export class UpdateCatalogueMedicineDto extends PartialType(CatalogueMedicineDto) {
}
export class CreateCategoryDto {
    categoryName;
    description;
}
__decorate([
    ApiProperty({ example: 'Painkillers' }),
    Transform(trim),
    IsNotEmpty({ message: 'Category name is required.' }),
    IsString(),
    MaxLength(100),
    __metadata("design:type", String)
], CreateCategoryDto.prototype, "categoryName", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Pain and fever relief' }),
    IsOptional(),
    Transform(trim),
    IsString(),
    MaxLength(500),
    __metadata("design:type", String)
], CreateCategoryDto.prototype, "description", void 0);
//# sourceMappingURL=catalogue.dto.js.map