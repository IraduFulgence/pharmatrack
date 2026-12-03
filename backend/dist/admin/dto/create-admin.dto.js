var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Matches } from 'class-validator';
export class CreateAdminDto {
    fullName;
    phoneNumber;
    email;
    password;
}
__decorate([
    ApiProperty({ example: 'Jane Admin' }),
    IsNotEmpty({ message: 'Full name is required.' }),
    IsString({ message: 'Full name must be a string.' }),
    __metadata("design:type", String)
], CreateAdminDto.prototype, "fullName", void 0);
__decorate([
    ApiProperty({ example: '+250788000001' }),
    IsNotEmpty({ message: 'Phone number is required.' }),
    Matches(/^\+[1-9]\d{1,14}$/, {
        message: 'Phone number must follow international format (e.g., +250788000001).',
    }),
    __metadata("design:type", String)
], CreateAdminDto.prototype, "phoneNumber", void 0);
__decorate([
    ApiProperty({ example: 'admin@pharmatrack.com' }),
    IsNotEmpty({ message: 'Email is required.' }),
    IsEmail({}, { message: 'Email must be a valid email address.' }),
    __metadata("design:type", String)
], CreateAdminDto.prototype, "email", void 0);
__decorate([
    ApiProperty({ example: 'Admin@12345' }),
    IsNotEmpty({ message: 'Password is required.' }),
    Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+=\-\[\]{}|;:'",.<>\/`~])[A-Za-z\d@$!%*?&#^()_+=\-\[\]{}|;:'",.<>\/`~]{8,}$/, {
        message: 'Password must contain at least 8 characters, including uppercase, lowercase, number, and special character.',
    }),
    __metadata("design:type", String)
], CreateAdminDto.prototype, "password", void 0);
//# sourceMappingURL=create-admin.dto.js.map