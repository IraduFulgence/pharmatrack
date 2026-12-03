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
import { IsDateString, IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';
export class RegisterSalePatientDto {
    fullName;
    phoneNumber;
    nationalId;
    email;
    dateOfBirth;
    gender;
    address;
    providerId;
    insuranceCardNumber;
}
__decorate([
    ApiProperty({ example: 'Marie Claire Mukamana', description: 'Patient full name' }),
    IsNotEmpty({ message: 'Full name is required.' }),
    IsString({ message: 'Full name must be a string.' }),
    __metadata("design:type", String)
], RegisterSalePatientDto.prototype, "fullName", void 0);
__decorate([
    ApiPropertyOptional({ example: '+250788112233' }),
    IsOptional(),
    Matches(/^\+[1-9]\d{1,14}$/, {
        message: 'Phone number must follow international format (e.g., +250788112233).',
    }),
    __metadata("design:type", String)
], RegisterSalePatientDto.prototype, "phoneNumber", void 0);
__decorate([
    ApiPropertyOptional({ example: '1199080012345678' }),
    IsOptional(),
    Matches(/^\d{16}$/, { message: 'National ID must contain exactly 16 digits.' }),
    __metadata("design:type", String)
], RegisterSalePatientDto.prototype, "nationalId", void 0);
__decorate([
    ApiPropertyOptional({ example: 'marie@example.rw' }),
    IsOptional(),
    IsEmail({}, { message: 'Email must be a valid email address.' }),
    __metadata("design:type", String)
], RegisterSalePatientDto.prototype, "email", void 0);
__decorate([
    ApiPropertyOptional({ example: '1990-08-15', description: 'Date of birth (YYYY-MM-DD)' }),
    IsOptional(),
    IsDateString({}, { message: 'Date of birth must be a valid date string (YYYY-MM-DD).' }),
    __metadata("design:type", String)
], RegisterSalePatientDto.prototype, "dateOfBirth", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Female', enum: ['Male', 'Female', 'Other'] }),
    IsOptional(),
    IsIn(['Male', 'Female', 'Other']),
    __metadata("design:type", String)
], RegisterSalePatientDto.prototype, "gender", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Kigali, Nyarugenge, KN 45 St' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], RegisterSalePatientDto.prototype, "address", void 0);
__decorate([
    ApiPropertyOptional({ example: 1, description: 'Insurance provider ID if adding insurance immediately' }),
    IsOptional(),
    __metadata("design:type", Number)
], RegisterSalePatientDto.prototype, "providerId", void 0);
__decorate([
    ApiPropertyOptional({ example: 'RAMA-00123456' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], RegisterSalePatientDto.prototype, "insuranceCardNumber", void 0);
//# sourceMappingURL=register-sale-patient.dto.js.map