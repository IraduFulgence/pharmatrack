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
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min, } from 'class-validator';
import { Type } from 'class-transformer';
export const ADJUSTMENT_TYPES = [
    'INCREASE',
    'DECREASE',
    'DAMAGED',
    'EXPIRED',
    'LOST',
    'PHYSICAL_COUNT',
];
export class StockAdjustmentDto {
    inventoryId;
    adjustmentType;
    quantity;
    reason;
    notes;
}
__decorate([
    ApiProperty({ example: 1, description: 'Inventory batch ID (inventory_id)' }),
    Type(() => Number),
    IsInt({ message: 'inventoryId must be an integer.' }),
    Min(1, { message: 'inventoryId must be a positive integer.' }),
    __metadata("design:type", Number)
], StockAdjustmentDto.prototype, "inventoryId", void 0);
__decorate([
    ApiProperty({
        example: 'DAMAGED',
        enum: ADJUSTMENT_TYPES,
        description: 'Type of adjustment to perform',
    }),
    IsNotEmpty({ message: 'Adjustment type is required.' }),
    IsIn(ADJUSTMENT_TYPES, {
        message: `Adjustment type must be one of: ${ADJUSTMENT_TYPES.join(', ')}.`,
    }),
    __metadata("design:type", String)
], StockAdjustmentDto.prototype, "adjustmentType", void 0);
__decorate([
    ApiProperty({
        example: 5,
        description: 'Quantity to adjust. For INCREASE, DECREASE, DAMAGED, EXPIRED, LOST, this is the delta (> 0). For PHYSICAL_COUNT, this is the counted total (>= 0).',
    }),
    Type(() => Number),
    IsInt({ message: 'Quantity must be an integer.' }),
    Min(0, { message: 'Quantity cannot be negative.' }),
    __metadata("design:type", Number)
], StockAdjustmentDto.prototype, "quantity", void 0);
__decorate([
    ApiProperty({ example: 'Water damage during storage inspection.', description: 'Mandatory reason for audit trail' }),
    IsNotEmpty({ message: 'Reason is required for all stock adjustments.' }),
    IsString({ message: 'Reason must be a string.' }),
    __metadata("design:type", String)
], StockAdjustmentDto.prototype, "reason", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Inspected by Pharmacist on duty.' }),
    IsOptional(),
    IsString({ message: 'Notes must be a string.' }),
    __metadata("design:type", String)
], StockAdjustmentDto.prototype, "notes", void 0);
//# sourceMappingURL=stock-adjustment.dto.js.map