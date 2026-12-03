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
import { IsDateString, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';
export const REPORT_TYPES = [
    'CURRENT_STOCK',
    'STOCK_IN',
    'STOCK_OUT',
    'LOW_STOCK',
    'EXPIRED',
    'NEAR_EXPIRY',
    'ADJUSTMENT',
    'VALUATION',
];
export class QueryReportDto {
    reportType;
    startDate;
    endDate;
    medicineId;
    batchNumber;
    transactionType;
    exportFormat = 'json';
}
__decorate([
    ApiProperty({
        example: 'CURRENT_STOCK',
        enum: REPORT_TYPES,
        description: 'Type of inventory report to generate',
    }),
    IsIn(REPORT_TYPES, {
        message: `reportType must be one of: ${REPORT_TYPES.join(', ')}.`,
    }),
    __metadata("design:type", String)
], QueryReportDto.prototype, "reportType", void 0);
__decorate([
    ApiPropertyOptional({ example: '2026-01-01', description: 'Start date filter (YYYY-MM-DD)' }),
    IsOptional(),
    IsDateString({}, { message: 'startDate must be a valid date string (YYYY-MM-DD).' }),
    __metadata("design:type", String)
], QueryReportDto.prototype, "startDate", void 0);
__decorate([
    ApiPropertyOptional({ example: '2026-12-31', description: 'End date filter (YYYY-MM-DD)' }),
    IsOptional(),
    IsDateString({}, { message: 'endDate must be a valid date string (YYYY-MM-DD).' }),
    __metadata("design:type", String)
], QueryReportDto.prototype, "endDate", void 0);
__decorate([
    ApiPropertyOptional({ example: 1, description: 'Filter by specific medicine ID' }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], QueryReportDto.prototype, "medicineId", void 0);
__decorate([
    ApiPropertyOptional({ example: 'BATCH-2026-001', description: 'Filter by batch number' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryReportDto.prototype, "batchNumber", void 0);
__decorate([
    ApiPropertyOptional({ example: 'STOCK_IN', description: 'Filter by transaction type' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryReportDto.prototype, "transactionType", void 0);
__decorate([
    ApiPropertyOptional({ example: 'json', enum: ['json', 'csv'], default: 'json' }),
    IsOptional(),
    IsIn(['json', 'csv']),
    __metadata("design:type", String)
], QueryReportDto.prototype, "exportFormat", void 0);
//# sourceMappingURL=query-report.dto.js.map