var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { Type } from 'class-transformer';
export const BATCH_STATUSES = ['ACTIVE', 'EXPIRED', 'DEPLETED', 'DISCARDED'];
export class UpdateBatchDto {
    purchasePrice;
    sellingPrice;
    unitPrice;
    reorderLevel;
    status;
    batchNumber;
    expiryDate;
}
__decorate([
    ApiPropertyOptional({ example: 12.0, description: 'Updated purchase price / cost' }),
    IsOptional(),
    Type(() => Number),
    IsNumber({}, { message: 'purchasePrice must be a valid number.' }),
    Min(0, { message: 'purchasePrice cannot be negative.' }),
    __metadata("design:type", Number)
], UpdateBatchDto.prototype, "purchasePrice", void 0);
__decorate([
    ApiPropertyOptional({ example: 18.0, description: 'Updated selling price to patient' }),
    IsOptional(),
    Type(() => Number),
    IsNumber({}, { message: 'sellingPrice must be a valid number.' }),
    Min(0, { message: 'sellingPrice cannot be negative.' }),
    __metadata("design:type", Number)
], UpdateBatchDto.prototype, "sellingPrice", void 0);
__decorate([
    ApiPropertyOptional({ example: 18.0, description: 'Updated unit price' }),
    IsOptional(),
    Type(() => Number),
    IsNumber({}, { message: 'unitPrice must be a valid number.' }),
    Min(0, { message: 'unitPrice cannot be negative.' }),
    __metadata("design:type", Number)
], UpdateBatchDto.prototype, "unitPrice", void 0);
__decorate([
    ApiPropertyOptional({ example: 15, description: 'Updated reorder level threshold' }),
    IsOptional(),
    Type(() => Number),
    IsInt({ message: 'reorderLevel must be an integer.' }),
    Min(0, { message: 'reorderLevel cannot be negative.' }),
    __metadata("design:type", Number)
], UpdateBatchDto.prototype, "reorderLevel", void 0);
__decorate([
    ApiPropertyOptional({ example: 'ACTIVE', enum: BATCH_STATUSES }),
    IsOptional(),
    IsIn(BATCH_STATUSES, {
        message: `status must be one of: ${BATCH_STATUSES.join(', ')}.`,
    }),
    __metadata("design:type", String)
], UpdateBatchDto.prototype, "status", void 0);
__decorate([
    ApiPropertyOptional({ example: 'BN-2026-014', description: 'Corrected batch number (unique per medicine in this pharmacy)' }),
    IsOptional(),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString({ message: 'batchNumber must be text.' }),
    IsNotEmpty({ message: 'Batch number cannot be empty.' }),
    MaxLength(100, { message: 'Batch number can be at most 100 characters.' }),
    __metadata("design:type", String)
], UpdateBatchDto.prototype, "batchNumber", void 0);
__decorate([
    ApiPropertyOptional({ example: '2027-06-30', description: 'Corrected expiry date (YYYY-MM-DD)' }),
    IsOptional(),
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'expiryDate must be a date in YYYY-MM-DD format.' }),
    __metadata("design:type", String)
], UpdateBatchDto.prototype, "expiryDate", void 0);
//# sourceMappingURL=update-batch.dto.js.map