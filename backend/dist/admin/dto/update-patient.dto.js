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
import { IsEmail, IsIn, IsOptional, IsString, Matches } from 'class-validator';
export class UpdatePatientDto {
    fullName;
    phoneNumber;
    email;
    gender;
}
__decorate([
    ApiPropertyOptional({ example: 'John Updated' }),
    IsOptional(),
    IsString({ message: 'Full name must be a string.' }),
    __metadata("design:type", String)
], UpdatePatientDto.prototype, "fullName", void 0);
__decorate([
    ApiPropertyOptional({ example: '+250788999999' }),
    IsOptional(),
    Matches(/^\+[1-9]\d{1,14}$/, {
        message: 'Phone number must follow international format (e.g., +250788999999).',
    }),
    __metadata("design:type", String)
], UpdatePatientDto.prototype, "phoneNumber", void 0);
__decorate([
    ApiPropertyOptional({ example: 'newemail@example.com' }),
    IsOptional(),
    IsEmail({}, { message: 'Email must be a valid email address.' }),
    __metadata("design:type", String)
], UpdatePatientDto.prototype, "email", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Female', enum: ['Male', 'Female', 'Other'] }),
    IsOptional(),
    IsIn(['Male', 'Female', 'Other'], {
        message: 'Gender must be Male, Female, or Other.',
    }),
    __metadata("design:type", String)
], UpdatePatientDto.prototype, "gender", void 0);
//# sourceMappingURL=update-patient.dto.js.map