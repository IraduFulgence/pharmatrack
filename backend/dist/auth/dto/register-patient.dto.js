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
import { IsDateString, IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches, } from 'class-validator';
export const HOUSEHOLD_ROLES = ['FAMILY_HEAD', 'SPOUSE', 'OTHER_ADULT'];
export class RegisterPatientDto {
    nationalId;
    fullName;
    dateOfBirth;
    phoneNumber;
    email;
    gender;
    householdRole;
    password;
}
__decorate([
    ApiPropertyOptional({
        example: '1234567890123456',
        description: 'National ID consisting of exactly 16 numerical digits (optional)',
    }),
    IsOptional(),
    Matches(/^\d{16}$/, {
        message: 'National ID must contain exactly 16 digits.',
    }),
    __metadata("design:type", String)
], RegisterPatientDto.prototype, "nationalId", void 0);
__decorate([
    ApiProperty({
        example: 'John Doe',
        description: 'Full name of the patient',
    }),
    IsNotEmpty({ message: 'Full name is required.' }),
    IsString({ message: 'Full name must be a string.' }),
    __metadata("design:type", String)
], RegisterPatientDto.prototype, "fullName", void 0);
__decorate([
    ApiProperty({
        example: '1998-05-15',
        description: 'Date of birth in YYYY-MM-DD format. Patients must be 18 or older to register themselves.',
    }),
    IsNotEmpty({ message: 'Date of birth is required.' }),
    Matches(/^\d{4}-\d{2}-\d{2}$/, {
        message: 'Date of birth must be in YYYY-MM-DD format.',
    }),
    IsDateString({ strict: true }, { message: 'Date of birth must be a valid calendar date in YYYY-MM-DD format.' }),
    __metadata("design:type", String)
], RegisterPatientDto.prototype, "dateOfBirth", void 0);
__decorate([
    ApiProperty({
        example: '+250788123456',
        description: 'International E.164 phone number with country code',
    }),
    IsNotEmpty({ message: 'Phone number is required.' }),
    Matches(/^\+[1-9]\d{1,14}$/, {
        message: 'Phone number must follow international format (e.g., +250788123456).',
    }),
    __metadata("design:type", String)
], RegisterPatientDto.prototype, "phoneNumber", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'john@example.com',
        description: 'Valid email address (optional)',
    }),
    IsOptional(),
    IsEmail({}, { message: 'Email must be a valid email address.' }),
    __metadata("design:type", String)
], RegisterPatientDto.prototype, "email", void 0);
__decorate([
    ApiProperty({
        example: 'Male',
        enum: ['Male', 'Female', 'Other'],
        description: 'Patient gender',
    }),
    IsNotEmpty({ message: 'Gender is required.' }),
    IsIn(['Male', 'Female', 'Other'], {
        message: 'Gender must be Male, Female, or Other.',
    }),
    __metadata("design:type", String)
], RegisterPatientDto.prototype, "gender", void 0);
__decorate([
    ApiProperty({
        example: 'FAMILY_HEAD',
        enum: HOUSEHOLD_ROLES,
        description: 'Role in the household: FAMILY_HEAD, SPOUSE, or OTHER_ADULT. Family heads and spouses can later build the family tree in their profile.',
    }),
    IsNotEmpty({ message: 'Tell us your role in your household.' }),
    IsIn(HOUSEHOLD_ROLES, {
        message: 'Household role must be FAMILY_HEAD, SPOUSE or OTHER_ADULT.',
    }),
    __metadata("design:type", String)
], RegisterPatientDto.prototype, "householdRole", void 0);
__decorate([
    ApiProperty({
        example: 'John@12345',
        description: 'Password (min 8 chars, at least 1 uppercase, 1 lowercase, 1 digit, 1 special character)',
    }),
    IsNotEmpty({ message: 'Password is required.' }),
    Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+=\-\[\]{}|;:'",.<>\/`~])[A-Za-z\d@$!%*?&#^()_+=\-\[\]{}|;:'",.<>\/`~]{8,}$/, {
        message: 'Password must contain at least 8 characters, including uppercase, lowercase, number, and special character.',
    }),
    __metadata("design:type", String)
], RegisterPatientDto.prototype, "password", void 0);
//# sourceMappingURL=register-patient.dto.js.map