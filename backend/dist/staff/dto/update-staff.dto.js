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
import { STAFF_ROLES } from './create-staff.dto.js';
export class UpdateStaffDto {
    fullName;
    phoneNumber;
    email;
    role;
}
__decorate([
    ApiPropertyOptional({ example: 'Jean Damascene Updated', description: 'Updated full name' }),
    IsOptional(),
    IsString({ message: 'Full name must be a string.' }),
    __metadata("design:type", String)
], UpdateStaffDto.prototype, "fullName", void 0);
__decorate([
    ApiPropertyOptional({ example: '+250788654321', description: 'Updated telephone number' }),
    IsOptional(),
    Matches(/^\+[1-9]\d{1,14}$/, {
        message: 'Telephone number must be in international format (e.g. +250788123456).',
    }),
    __metadata("design:type", String)
], UpdateStaffDto.prototype, "phoneNumber", void 0);
__decorate([
    ApiPropertyOptional({ example: 'newemail@pharmacy.rw', description: 'Updated email address' }),
    IsOptional(),
    IsEmail({}, { message: 'Invalid email format.' }),
    __metadata("design:type", String)
], UpdateStaffDto.prototype, "email", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'PHARMACIST',
        enum: STAFF_ROLES,
        description: 'Updated role: PHARMACIST or SALES_OFFICER',
    }),
    IsOptional(),
    IsIn(STAFF_ROLES, {
        message: `Role must be one of: ${STAFF_ROLES.join(', ')}.`,
    }),
    __metadata("design:type", String)
], UpdateStaffDto.prototype, "role", void 0);
//# sourceMappingURL=update-staff.dto.js.map