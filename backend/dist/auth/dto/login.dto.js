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
import { IsNotEmpty, IsString } from 'class-validator';
export class LoginDto {
    identifier;
    password;
}
__decorate([
    ApiProperty({
        example: 'john@example.com',
        description: 'Email address or international phone number (e.g. +250788123456)',
    }),
    IsNotEmpty({ message: 'Identifier (email or phone number) is required.' }),
    IsString({ message: 'Identifier must be a string.' }),
    __metadata("design:type", String)
], LoginDto.prototype, "identifier", void 0);
__decorate([
    ApiProperty({
        example: 'John@12345',
        description: 'User account password',
    }),
    IsNotEmpty({ message: 'Password is required.' }),
    IsString({ message: 'Password must be a string.' }),
    __metadata("design:type", String)
], LoginDto.prototype, "password", void 0);
//# sourceMappingURL=login.dto.js.map