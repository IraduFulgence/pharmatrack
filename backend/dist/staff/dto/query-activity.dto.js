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
import { IsOptional, IsString } from 'class-validator';
export class QueryActivityDto {
    staffId;
    action;
    startDate;
    endDate;
    page;
    limit;
}
__decorate([
    ApiPropertyOptional({ description: 'Filter by staff user ID' }),
    IsOptional(),
    __metadata("design:type", Number)
], QueryActivityDto.prototype, "staffId", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Filter by activity action (e.g. SALE_COMPLETED, STOCK_IN, STAFF_REGISTERED)' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryActivityDto.prototype, "action", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Start date in YYYY-MM-DD format' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryActivityDto.prototype, "startDate", void 0);
__decorate([
    ApiPropertyOptional({ description: 'End date in YYYY-MM-DD format' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], QueryActivityDto.prototype, "endDate", void 0);
__decorate([
    ApiPropertyOptional({ default: 1 }),
    IsOptional(),
    __metadata("design:type", Number)
], QueryActivityDto.prototype, "page", void 0);
__decorate([
    ApiPropertyOptional({ default: 20 }),
    IsOptional(),
    __metadata("design:type", Number)
], QueryActivityDto.prototype, "limit", void 0);
//# sourceMappingURL=query-activity.dto.js.map