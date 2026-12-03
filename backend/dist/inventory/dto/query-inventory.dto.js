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
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Type, Transform } from 'class-transformer';
export class QueryInventoryDto {
    search;
    page = 1;
    limit = 10;
    dosageForm;
    requiresPrescription;
    stockStatus = 'ALL';
    expiryStatus = 'ALL';
    sortBy = 'name';
    sortOrder = 'ASC';
}
__decorate([
    ApiPropertyOptional({ example: 'Paracetamol', description: 'Search across medicine name, generic name, brand name, strength, batch number' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryInventoryDto.prototype, "search", void 0);
__decorate([
    ApiPropertyOptional({ example: 1, default: 1 }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], QueryInventoryDto.prototype, "page", void 0);
__decorate([
    ApiPropertyOptional({ example: 10, default: 10 }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], QueryInventoryDto.prototype, "limit", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Tablet', description: 'Filter by dosage form' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryInventoryDto.prototype, "dosageForm", void 0);
__decorate([
    ApiPropertyOptional({ example: 'true', description: 'Filter by prescription requirement' }),
    IsOptional(),
    Transform(({ value }) => {
        if (value === 'true' || value === true)
            return true;
        if (value === 'false' || value === false)
            return false;
        return undefined;
    }),
    __metadata("design:type", Boolean)
], QueryInventoryDto.prototype, "requiresPrescription", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'ALL',
        enum: ['ALL', 'IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK', 'EXPIRED'],
        description: 'Filter by stock status',
    }),
    IsOptional(),
    IsIn(['ALL', 'IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK', 'EXPIRED']),
    __metadata("design:type", String)
], QueryInventoryDto.prototype, "stockStatus", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'ALL',
        enum: ['ALL', 'VALID', 'EXPIRING_30', 'EXPIRING_60', 'EXPIRING_90', 'EXPIRED'],
        description: 'Filter by expiry timeframe',
    }),
    IsOptional(),
    IsIn(['ALL', 'VALID', 'EXPIRING_30', 'EXPIRING_60', 'EXPIRING_90', 'EXPIRED']),
    __metadata("design:type", String)
], QueryInventoryDto.prototype, "expiryStatus", void 0);
__decorate([
    ApiPropertyOptional({ example: 'name', enum: ['name', 'quantity', 'expiry', 'created_at', 'unit_price'] }),
    IsOptional(),
    IsIn(['name', 'quantity', 'expiry', 'created_at', 'unit_price']),
    __metadata("design:type", String)
], QueryInventoryDto.prototype, "sortBy", void 0);
__decorate([
    ApiPropertyOptional({ example: 'ASC', enum: ['ASC', 'DESC'] }),
    IsOptional(),
    IsIn(['ASC', 'DESC']),
    __metadata("design:type", String)
], QueryInventoryDto.prototype, "sortOrder", void 0);
//# sourceMappingURL=query-inventory.dto.js.map