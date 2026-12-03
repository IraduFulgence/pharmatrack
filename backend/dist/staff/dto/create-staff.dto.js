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
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';
export const STAFF_ROLES = ['PHARMACIST', 'SALES_OFFICER'];
export class CreateStaffDto {
    fullName;
    phoneNumber;
    email;
    role;
}
__decorate([
    ApiProperty({ example: 'Jean Damascene', description: 'Full name of the staff member' }),
    IsNotEmpty({ message: 'Full name is required.' }),
    IsString({ message: 'Full name must be a string.' }),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "fullName", void 0);
__decorate([
    ApiProperty({ example: '+250788123456', description: 'Telephone number in international format' }),
    IsNotEmpty({ message: 'Telephone number is required.' }),
    Matches(/^\+[1-9]\d{1,14}$/, {
        message: 'Telephone number must be in international format (e.g. +250788123456).',
    }),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "phoneNumber", void 0);
__decorate([
    ApiPropertyOptional({ example: 'staff@pharmacy.rw', description: 'Email address (optional)' }),
    IsOptional(),
    IsEmail({}, { message: 'Invalid email format.' }),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "email", void 0);
__decorate([
    ApiProperty({
        example: 'PHARMACIST',
        enum: STAFF_ROLES,
        description: 'Assigned staff role: PHARMACIST or SALES_OFFICER',
    }),
    IsNotEmpty({ message: 'Role is required.' }),
    IsIn(STAFF_ROLES, {
        message: `Role must be one of: ${STAFF_ROLES.join(', ')}.`,
    }),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "role", void 0);
//# sourceMappingURL=create-staff.dto.js.map