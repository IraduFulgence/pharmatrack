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
import { IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';
export class ActivateStaffDto {
    identifier;
    activationCode;
    password;
    confirmPassword;
}
__decorate([
    ApiProperty({ example: '+250788123456 or staff@pharmacy.rw', description: 'Staff email or phone number' }),
    IsNotEmpty({ message: 'Identifier (email or telephone number) is required.' }),
    IsString({ message: 'Identifier must be a string.' }),
    __metadata("design:type", String)
], ActivateStaffDto.prototype, "identifier", void 0);
__decorate([
    ApiProperty({ example: '123456', description: '6-digit activation code or secure token' }),
    IsNotEmpty({ message: 'Activation code is required.' }),
    IsString({ message: 'Activation code must be a string.' }),
    __metadata("design:type", String)
], ActivateStaffDto.prototype, "activationCode", void 0);
__decorate([
    ApiProperty({ example: 'Str0ngP@ssw0rd!', description: 'New permanent password' }),
    IsNotEmpty({ message: 'Password is required.' }),
    MinLength(8, { message: 'Password must be at least 8 characters long.' }),
    Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+=\-\[\]{}|;:'",.<>\/`~])[A-Za-z\d@$!%*?&#^()_+=\-\[\]{}|;:'",.<>\/`~]{8,}$/, {
        message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.',
    }),
    __metadata("design:type", String)
], ActivateStaffDto.prototype, "password", void 0);
__decorate([
    ApiProperty({ example: 'Str0ngP@ssw0rd!', description: 'Confirmation of new permanent password' }),
    IsNotEmpty({ message: 'Password confirmation is required.' }),
    __metadata("design:type", String)
], ActivateStaffDto.prototype, "confirmPassword", void 0);
//# sourceMappingURL=activate-staff.dto.js.map