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
import { IsArray, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, Min, ValidateNested, } from 'class-validator';
import { Type } from 'class-transformer';
import { PAYMENT_CATEGORIES, SaleItemDto } from './create-sale.dto.js';
export class CalculateBillDto {
    paymentCategory;
    items;
    providerId;
    globalCoveragePercentage;
    discountAmount = 0;
}
__decorate([
    ApiProperty({
        example: 'INSURANCE',
        enum: PAYMENT_CATEGORIES,
        description: 'Payment category: PRIVATE or INSURANCE',
    }),
    IsNotEmpty({ message: 'paymentCategory is required.' }),
    IsIn(PAYMENT_CATEGORIES, {
        message: `paymentCategory must be one of: ${PAYMENT_CATEGORIES.join(', ')}.`,
    }),
    __metadata("design:type", String)
], CalculateBillDto.prototype, "paymentCategory", void 0);
__decorate([
    ApiProperty({
        type: [SaleItemDto],
        description: 'Items to calculate the bill for',
    }),
    IsArray({ message: 'items must be an array.' }),
    ValidateNested({ each: true }),
    Type(() => SaleItemDto),
    __metadata("design:type", Array)
], CalculateBillDto.prototype, "items", void 0);
__decorate([
    ApiPropertyOptional({
        example: 1,
        description: 'Insurance provider ID (used to fetch default coverage rate)',
    }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    __metadata("design:type", Number)
], CalculateBillDto.prototype, "providerId", void 0);
__decorate([
    ApiPropertyOptional({
        example: 75.0,
        description: 'Explicit global insurance coverage percentage override (e.g. 75.00)',
    }),
    IsOptional(),
    Type(() => Number),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CalculateBillDto.prototype, "globalCoveragePercentage", void 0);
__decorate([
    ApiPropertyOptional({
        example: 0,
        description: 'Optional discount in RWF',
        default: 0,
    }),
    IsOptional(),
    Type(() => Number),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CalculateBillDto.prototype, "discountAmount", void 0);
//# sourceMappingURL=calculate-bill.dto.js.map