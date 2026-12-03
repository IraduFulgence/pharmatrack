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
import { IsDateString, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';
export class QuerySalesDto {
    search;
    startDate;
    endDate;
    paymentCategory = 'ALL';
    paymentStatus = 'ALL';
    providerId;
    page = 1;
    limit = 10;
    sortBy = 'created_at';
    sortOrder = 'DESC';
}
__decorate([
    ApiPropertyOptional({ example: 'REC-20261109-0001', description: 'Search by receipt number, customer name, phone, or medicine name' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QuerySalesDto.prototype, "search", void 0);
__decorate([
    ApiPropertyOptional({ example: '2026-11-01', description: 'Start date filter (YYYY-MM-DD)' }),
    IsOptional(),
    IsDateString({}, { message: 'startDate must be a valid date string (YYYY-MM-DD).' }),
    __metadata("design:type", String)
], QuerySalesDto.prototype, "startDate", void 0);
__decorate([
    ApiPropertyOptional({ example: '2026-11-30', description: 'End date filter (YYYY-MM-DD)' }),
    IsOptional(),
    IsDateString({}, { message: 'endDate must be a valid date string (YYYY-MM-DD).' }),
    __metadata("design:type", String)
], QuerySalesDto.prototype, "endDate", void 0);
__decorate([
    ApiPropertyOptional({ example: 'PRIVATE', enum: ['ALL', 'PRIVATE', 'INSURANCE'] }),
    IsOptional(),
    IsIn(['ALL', 'PRIVATE', 'INSURANCE']),
    __metadata("design:type", String)
], QuerySalesDto.prototype, "paymentCategory", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'ALL',
        enum: ['ALL', 'PAID', 'PARTIAL', 'PENDING', 'REFUNDED', 'CANCELLED'],
    }),
    IsOptional(),
    IsIn(['ALL', 'PAID', 'PARTIAL', 'PENDING', 'REFUNDED', 'CANCELLED']),
    __metadata("design:type", String)
], QuerySalesDto.prototype, "paymentStatus", void 0);
__decorate([
    ApiPropertyOptional({ example: 1, description: 'Filter by insurance provider ID' }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    __metadata("design:type", Number)
], QuerySalesDto.prototype, "providerId", void 0);
__decorate([
    ApiPropertyOptional({ example: 1, default: 1 }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], QuerySalesDto.prototype, "page", void 0);
__decorate([
    ApiPropertyOptional({ example: 10, default: 10 }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], QuerySalesDto.prototype, "limit", void 0);
__decorate([
    ApiPropertyOptional({ example: 'created_at', enum: ['created_at', 'total_amount', 'receipt_number'] }),
    IsOptional(),
    IsIn(['created_at', 'total_amount', 'receipt_number']),
    __metadata("design:type", String)
], QuerySalesDto.prototype, "sortBy", void 0);
__decorate([
    ApiPropertyOptional({ example: 'DESC', enum: ['ASC', 'DESC'] }),
    IsOptional(),
    IsIn(['ASC', 'DESC']),
    __metadata("design:type", String)
], QuerySalesDto.prototype, "sortOrder", void 0);
//# sourceMappingURL=query-sales.dto.js.map