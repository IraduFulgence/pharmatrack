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
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';
export class UpdateProfileDto {
    fullName;
    email;
    phoneNumber;
    password;
    currentPassword;
}
__decorate([
    ApiPropertyOptional(),
    IsOptional(),
    IsString(),
    MinLength(2),
    MaxLength(150),
    __metadata("design:type", String)
], UpdateProfileDto.prototype, "fullName", void 0);
__decorate([
    ApiPropertyOptional(),
    IsOptional(),
    IsString(),
    ValidateIf((o) => o.email !== ''),
    IsEmail({}, { message: 'Email must be a valid email address.' }),
    __metadata("design:type", String)
], UpdateProfileDto.prototype, "email", void 0);
__decorate([
    ApiPropertyOptional({ example: '+250788123456' }),
    IsOptional(),
    Matches(/^\+[1-9]\d{6,14}$/, {
        message: 'Phone number must follow international format (e.g., +250788123456).',
    }),
    __metadata("design:type", String)
], UpdateProfileDto.prototype, "phoneNumber", void 0);
__decorate([
    ApiPropertyOptional(),
    IsOptional(),
    IsString(),
    MinLength(8, { message: 'The new password must be at least 8 characters.' }),
    MaxLength(128),
    __metadata("design:type", String)
], UpdateProfileDto.prototype, "password", void 0);
__decorate([
    ApiPropertyOptional(),
    IsOptional(),
    IsString(),
    MaxLength(128),
    __metadata("design:type", String)
], UpdateProfileDto.prototype, "currentPassword", void 0);
//# sourceMappingURL=update-profile.dto.js.map