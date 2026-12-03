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
import { IsEmail, IsNumber, IsOptional, IsString, Matches } from 'class-validator';
export class UpdatePharmacyProfileDto {
    pharmacyName;
    locationAddress;
    latitude;
    longitude;
    phoneNumber;
    email;
}
__decorate([
    ApiPropertyOptional({ example: 'Kigali City Central Pharmacy', description: 'Pharmacy commercial name' }),
    IsOptional(),
    IsString({ message: 'Pharmacy name must be a string.' }),
    __metadata("design:type", String)
], UpdatePharmacyProfileDto.prototype, "pharmacyName", void 0);
__decorate([
    ApiPropertyOptional({ example: 'KN 4 Ave, Kigali, Rwanda', description: 'Physical address' }),
    IsOptional(),
    IsString({ message: 'Location address must be a string.' }),
    __metadata("design:type", String)
], UpdatePharmacyProfileDto.prototype, "locationAddress", void 0);
__decorate([
    ApiPropertyOptional({ example: -1.9545, description: 'GPS Latitude' }),
    IsOptional(),
    IsNumber({}, { message: 'Latitude must be a valid number.' }),
    __metadata("design:type", Number)
], UpdatePharmacyProfileDto.prototype, "latitude", void 0);
__decorate([
    ApiPropertyOptional({ example: 30.0612, description: 'GPS Longitude' }),
    IsOptional(),
    IsNumber({}, { message: 'Longitude must be a valid number.' }),
    __metadata("design:type", Number)
], UpdatePharmacyProfileDto.prototype, "longitude", void 0);
__decorate([
    ApiPropertyOptional({ example: '+250788123456', description: 'Pharmacy contact telephone' }),
    IsOptional(),
    Matches(/^\+[1-9]\d{1,14}$/, {
        message: 'Telephone number must be in international format (e.g. +250788123456).',
    }),
    __metadata("design:type", String)
], UpdatePharmacyProfileDto.prototype, "phoneNumber", void 0);
__decorate([
    ApiPropertyOptional({ example: 'info@kigalipharmacy.rw', description: 'Pharmacy contact email' }),
    IsOptional(),
    IsEmail({}, { message: 'Invalid email address.' }),
    __metadata("design:type", String)
], UpdatePharmacyProfileDto.prototype, "email", void 0);
//# sourceMappingURL=update-pharmacy-profile.dto.js.map