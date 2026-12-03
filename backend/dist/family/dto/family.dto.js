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
import { IsDateString, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength, } from 'class-validator';
export const MEMBER_RELATIONSHIPS = ['SPOUSE', 'CHILD', 'PARENT', 'SIBLING', 'OTHER'];
export class CreateFamilyDto {
    familyName;
}
__decorate([
    ApiPropertyOptional({ example: 'Mugisha family' }),
    IsOptional(),
    IsString(),
    MaxLength(100, { message: 'Family name cannot exceed 100 characters.' }),
    __metadata("design:type", String)
], CreateFamilyDto.prototype, "familyName", void 0);
export class AddDependentDto {
    fullName;
    dateOfBirth;
    gender;
    relationship;
    phoneNumber;
    nationalId;
}
__decorate([
    ApiProperty({ example: 'Keza Mugisha' }),
    IsNotEmpty({ message: 'Full name is required.' }),
    IsString(),
    MinLength(3, { message: 'Full name must be at least 3 characters.' }),
    MaxLength(150),
    __metadata("design:type", String)
], AddDependentDto.prototype, "fullName", void 0);
__decorate([
    ApiProperty({ example: '2016-04-12' }),
    IsNotEmpty({ message: 'Date of birth is required.' }),
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date of birth must be in YYYY-MM-DD format.' }),
    IsDateString({ strict: true }, { message: 'Date of birth must be a valid date.' }),
    __metadata("design:type", String)
], AddDependentDto.prototype, "dateOfBirth", void 0);
__decorate([
    ApiProperty({ enum: ['Male', 'Female', 'Other'] }),
    IsIn(['Male', 'Female', 'Other'], { message: 'Gender must be Male, Female, or Other.' }),
    __metadata("design:type", String)
], AddDependentDto.prototype, "gender", void 0);
__decorate([
    ApiProperty({ enum: MEMBER_RELATIONSHIPS, example: 'CHILD' }),
    IsIn(MEMBER_RELATIONSHIPS, {
        message: 'Relationship must be SPOUSE, CHILD, PARENT, SIBLING or OTHER.',
    }),
    __metadata("design:type", String)
], AddDependentDto.prototype, "relationship", void 0);
__decorate([
    ApiPropertyOptional({ example: '+250788123456', description: 'Only if the member has a phone of their own (numbers are unique).' }),
    IsOptional(),
    Matches(/^\+[1-9]\d{1,14}$/, { message: 'Phone number must follow international format (e.g., +250788123456).' }),
    __metadata("design:type", String)
], AddDependentDto.prototype, "phoneNumber", void 0);
__decorate([
    ApiPropertyOptional({ example: '1201680012345012' }),
    IsOptional(),
    Matches(/^\d{16}$/, { message: 'National ID must contain exactly 16 digits.' }),
    __metadata("design:type", String)
], AddDependentDto.prototype, "nationalId", void 0);
export class UpdateDependentDto {
    fullName;
    dateOfBirth;
    gender;
    relationship;
    phoneNumber;
    nationalId;
}
__decorate([
    ApiPropertyOptional(),
    IsOptional(),
    IsString(),
    MinLength(3, { message: 'Full name must be at least 3 characters.' }),
    MaxLength(150),
    __metadata("design:type", String)
], UpdateDependentDto.prototype, "fullName", void 0);
__decorate([
    ApiPropertyOptional(),
    IsOptional(),
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date of birth must be in YYYY-MM-DD format.' }),
    IsDateString({ strict: true }, { message: 'Date of birth must be a valid date.' }),
    __metadata("design:type", String)
], UpdateDependentDto.prototype, "dateOfBirth", void 0);
__decorate([
    ApiPropertyOptional({ enum: ['Male', 'Female', 'Other'] }),
    IsOptional(),
    IsIn(['Male', 'Female', 'Other'], { message: 'Gender must be Male, Female, or Other.' }),
    __metadata("design:type", String)
], UpdateDependentDto.prototype, "gender", void 0);
__decorate([
    ApiPropertyOptional({ enum: MEMBER_RELATIONSHIPS }),
    IsOptional(),
    IsIn(MEMBER_RELATIONSHIPS, {
        message: 'Relationship must be SPOUSE, CHILD, PARENT, SIBLING or OTHER.',
    }),
    __metadata("design:type", String)
], UpdateDependentDto.prototype, "relationship", void 0);
__decorate([
    ApiPropertyOptional(),
    IsOptional(),
    Matches(/^\+[1-9]\d{1,14}$/, { message: 'Phone number must follow international format (e.g., +250788123456).' }),
    __metadata("design:type", String)
], UpdateDependentDto.prototype, "phoneNumber", void 0);
__decorate([
    ApiPropertyOptional(),
    IsOptional(),
    Matches(/^\d{16}$/, { message: 'National ID must contain exactly 16 digits.' }),
    __metadata("design:type", String)
], UpdateDependentDto.prototype, "nationalId", void 0);
export class InviteMemberDto {
    identifier;
    relationship;
}
__decorate([
    ApiProperty({ example: '+250788123456', description: 'Their phone number or email' }),
    IsNotEmpty({ message: 'Enter their phone number or email.' }),
    IsString(),
    MaxLength(255),
    __metadata("design:type", String)
], InviteMemberDto.prototype, "identifier", void 0);
__decorate([
    ApiProperty({ enum: MEMBER_RELATIONSHIPS, example: 'SPOUSE' }),
    IsIn(MEMBER_RELATIONSHIPS, {
        message: 'Relationship must be SPOUSE, CHILD, PARENT, SIBLING or OTHER.',
    }),
    __metadata("design:type", String)
], InviteMemberDto.prototype, "relationship", void 0);
//# sourceMappingURL=family.dto.js.map