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
import { IsNumber, IsOptional, IsString, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
export class NearbyPharmaciesDto {
    latitude;
    longitude;
    medicineId;
}
__decorate([
    ApiPropertyOptional({
        example: -1.9441,
        description: 'Patient latitude',
    }),
    Type(() => Number),
    IsNumber(),
    Min(-90),
    Max(90),
    __metadata("design:type", Number)
], NearbyPharmaciesDto.prototype, "latitude", void 0);
__decorate([
    ApiPropertyOptional({
        example: 30.0619,
        description: 'Patient longitude',
    }),
    Type(() => Number),
    IsNumber(),
    Min(-180),
    Max(180),
    __metadata("design:type", Number)
], NearbyPharmaciesDto.prototype, "longitude", void 0);
__decorate([
    ApiPropertyOptional({
        example: '1',
        description: 'Optional medicine ID to filter pharmacies by stock',
    }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], NearbyPharmaciesDto.prototype, "medicineId", void 0);
//# sourceMappingURL=nearby-pharmacies.dto.js.map