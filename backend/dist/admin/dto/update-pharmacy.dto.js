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
import { IsBoolean, IsEmail, IsIn, IsNumber, IsOptional, IsString, Matches, } from 'class-validator';
export class UpdatePharmacyDto {
    pharmacyName;
    phoneNumber;
    email;
    tin;
    locationAddress;
    latitude;
    longitude;
    verificationStatus;
    isActive;
}
__decorate([
    ApiPropertyOptional({
        example: 'Kigali Central Pharmacy',
        description: 'Registered business name of the pharmacy',
    }),
    IsOptional(),
    IsString({ message: 'Pharmacy name must be a string.' }),
    __metadata("design:type", String)
], UpdatePharmacyDto.prototype, "pharmacyName", void 0);
__decorate([
    ApiPropertyOptional({
        example: '+250788123456',
        description: 'International E.164 phone number with country code',
    }),
    IsOptional(),
    Matches(/^\+[1-9]\d{1,14}$/, {
        message: 'Phone number must follow international format (e.g., +250788123456).',
    }),
    __metadata("design:type", String)
], UpdatePharmacyDto.prototype, "phoneNumber", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'kigalipharmacy@example.com',
        description: 'Valid pharmacy business email address',
    }),
    IsOptional(),
    IsEmail({}, { message: 'Email must be a valid email address.' }),
    __metadata("design:type", String)
], UpdatePharmacyDto.prototype, "email", void 0);
__decorate([
    ApiPropertyOptional({
        example: '123456789',
        description: 'Tax Identification Number (TIN) — exactly 9 digits',
    }),
    IsOptional(),
    Matches(/^\d{9}$/, {
        message: 'TIN must contain exactly 9 digits.',
    }),
    __metadata("design:type", String)
], UpdatePharmacyDto.prototype, "tin", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'KN 4 Ave, Kigali, Rwanda',
        description: 'Physical location address of the pharmacy',
    }),
    IsOptional(),
    IsString({ message: 'Location address must be a string.' }),
    __metadata("design:type", String)
], UpdatePharmacyDto.prototype, "locationAddress", void 0);
__decorate([
    ApiPropertyOptional({
        example: -1.9441,
        description: 'Latitude coordinates',
    }),
    IsOptional(),
    IsNumber({}, { message: 'Latitude must be a number.' }),
    __metadata("design:type", Number)
], UpdatePharmacyDto.prototype, "latitude", void 0);
__decorate([
    ApiPropertyOptional({
        example: 30.0619,
        description: 'Longitude coordinates',
    }),
    IsOptional(),
    IsNumber({}, { message: 'Longitude must be a number.' }),
    __metadata("design:type", Number)
], UpdatePharmacyDto.prototype, "longitude", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'APPROVED',
        enum: ['APPROVED', 'PENDING', 'REJECTED'],
        description: 'Verification status',
    }),
    IsOptional(),
    IsIn(['APPROVED', 'PENDING', 'REJECTED'], {
        message: 'Verification status must be APPROVED, PENDING, or REJECTED.',
    }),
    __metadata("design:type", String)
], UpdatePharmacyDto.prototype, "verificationStatus", void 0);
__decorate([
    ApiPropertyOptional({
        example: true,
        description: 'Activation status of the pharmacy',
    }),
    IsOptional(),
    IsBoolean({ message: 'isActive must be a boolean.' }),
    __metadata("design:type", Boolean)
], UpdatePharmacyDto.prototype, "isActive", void 0);
//# sourceMappingURL=update-pharmacy.dto.js.map