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
import { IsDateString, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min, } from 'class-validator';
import { Type } from 'class-transformer';
export class AddStockDto {
    medicineId;
    batchNumber;
    quantityReceived;
    purchasePrice;
    sellingPrice;
    unitPrice;
    expiryDate;
    reorderLevel;
    notes;
}
__decorate([
    ApiProperty({ example: 1, description: 'ID of the medicine from central catalogue' }),
    Type(() => Number),
    IsInt({ message: 'medicineId must be an integer.' }),
    Min(1, { message: 'medicineId must be a positive integer.' }),
    __metadata("design:type", Number)
], AddStockDto.prototype, "medicineId", void 0);
__decorate([
    ApiProperty({ example: 'BATCH-2026-001', description: 'Manufacturer batch number' }),
    IsNotEmpty({ message: 'Batch number is required.' }),
    IsString({ message: 'Batch number must be a string.' }),
    __metadata("design:type", String)
], AddStockDto.prototype, "batchNumber", void 0);
__decorate([
    ApiProperty({ example: 100, description: 'Quantity received (must be greater than 0)' }),
    Type(() => Number),
    IsInt({ message: 'Quantity received must be an integer.' }),
    Min(1, { message: 'Quantity received must be greater than zero.' }),
    __metadata("design:type", Number)
], AddStockDto.prototype, "quantityReceived", void 0);
__decorate([
    ApiPropertyOptional({ example: 12.0, description: 'Purchase price / cost incurred by the pharmacy' }),
    IsOptional(),
    Type(() => Number),
    IsNumber({}, { message: 'Purchase price must be a valid number.' }),
    Min(0, { message: 'Purchase price cannot be negative.' }),
    __metadata("design:type", Number)
], AddStockDto.prototype, "purchasePrice", void 0);
__decorate([
    ApiPropertyOptional({ example: 15.5, description: 'Selling price charged to patient' }),
    IsOptional(),
    Type(() => Number),
    IsNumber({}, { message: 'Selling price must be a valid number.' }),
    Min(0, { message: 'Selling price cannot be negative.' }),
    __metadata("design:type", Number)
], AddStockDto.prototype, "sellingPrice", void 0);
__decorate([
    ApiPropertyOptional({ example: 15.5, description: 'Unit selling / inventory price per item' }),
    IsOptional(),
    Type(() => Number),
    IsNumber({}, { message: 'Unit price must be a valid number.' }),
    Min(0, { message: 'Unit price cannot be negative.' }),
    __metadata("design:type", Number)
], AddStockDto.prototype, "unitPrice", void 0);
__decorate([
    ApiProperty({ example: '2027-12-31', description: 'Expiry date (YYYY-MM-DD)' }),
    IsNotEmpty({ message: 'Expiry date is required.' }),
    IsDateString({}, { message: 'Expiry date must be a valid date (YYYY-MM-DD).' }),
    __metadata("design:type", String)
], AddStockDto.prototype, "expiryDate", void 0);
__decorate([
    ApiPropertyOptional({ example: 10, description: 'Configurable low-stock reorder threshold' }),
    IsOptional(),
    Type(() => Number),
    IsInt({ message: 'Reorder level must be an integer.' }),
    Min(0, { message: 'Reorder level cannot be negative.' }),
    __metadata("design:type", Number)
], AddStockDto.prototype, "reorderLevel", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Initial stock from Central Medical Stores supplier' }),
    IsOptional(),
    IsString({ message: 'Notes must be a string.' }),
    __metadata("design:type", String)
], AddStockDto.prototype, "notes", void 0);
//# sourceMappingURL=add-stock.dto.js.map