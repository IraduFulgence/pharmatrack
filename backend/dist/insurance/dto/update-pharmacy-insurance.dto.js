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
import { Type } from 'class-transformer';
import { IsBoolean, IsNumber, IsOptional, Max, Min } from 'class-validator';
export class UpdatePharmacyInsuranceDto {
    coveragePercentage;
    isActive;
}
__decorate([
    ApiPropertyOptional({ example: 80, description: 'New coverage percentage (0-100)' }),
    IsOptional(),
    Type(() => Number),
    IsNumber({}, { message: 'coveragePercentage must be a number.' }),
    Min(0, { message: 'coveragePercentage cannot be below 0.' }),
    Max(100, { message: 'coveragePercentage cannot be above 100.' }),
    __metadata("design:type", Number)
], UpdatePharmacyInsuranceDto.prototype, "coveragePercentage", void 0);
__decorate([
    ApiPropertyOptional({ example: true, description: 'Whether the pharmacy currently accepts this insurer' }),
    IsOptional(),
    IsBoolean({ message: 'isActive must be true or false.' }),
    __metadata("design:type", Boolean)
], UpdatePharmacyInsuranceDto.prototype, "isActive", void 0);
//# sourceMappingURL=update-pharmacy-insurance.dto.js.map