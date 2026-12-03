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
import { IsArray, IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min, ValidateNested, } from 'class-validator';
import { Type } from 'class-transformer';
export class RefundItemDto {
    saleItemId;
    quantity;
    restoreToInventory;
}
__decorate([
    ApiProperty({ example: 1, description: 'sale_item_id from original sale' }),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], RefundItemDto.prototype, "saleItemId", void 0);
__decorate([
    ApiProperty({ example: 1, description: 'Quantity being returned / refunded' }),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], RefundItemDto.prototype, "quantity", void 0);
__decorate([
    ApiProperty({
        example: true,
        description: 'Whether the returned medicine is in good condition and accepted back into physical inventory',
        default: true,
    }),
    IsBoolean(),
    __metadata("design:type", Boolean)
], RefundItemDto.prototype, "restoreToInventory", void 0);
export class RefundSaleDto {
    reason;
    items;
    refundAmount;
    refundMethod;
    notes;
}
__decorate([
    ApiProperty({
        example: 'Patient experienced adverse reaction and doctor changed prescription.',
        description: 'Mandatory reason for refund/cancellation',
    }),
    IsNotEmpty({ message: 'Reason is required for refund or cancellation.' }),
    IsString({ message: 'Reason must be a string.' }),
    __metadata("design:type", String)
], RefundSaleDto.prototype, "reason", void 0);
__decorate([
    ApiPropertyOptional({
        type: [RefundItemDto],
        description: 'Specific items to return. If omitted, full sale is refunded.',
    }),
    IsOptional(),
    IsArray(),
    ValidateNested({ each: true }),
    Type(() => RefundItemDto),
    __metadata("design:type", Array)
], RefundSaleDto.prototype, "items", void 0);
__decorate([
    ApiPropertyOptional({
        example: 2500,
        description: 'Amount refunded to patient in RWF',
    }),
    IsOptional(),
    Type(() => Number),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], RefundSaleDto.prototype, "refundAmount", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'CASH',
        description: 'Method by which refund was disbursed to patient',
    }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], RefundSaleDto.prototype, "refundMethod", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Authorized by Chief Pharmacist.' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], RefundSaleDto.prototype, "notes", void 0);
//# sourceMappingURL=refund-sale.dto.js.map