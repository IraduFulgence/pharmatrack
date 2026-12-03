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
import { IsNotEmpty, IsString, MinLength } from 'class-validator';
export class RejectPharmacyDto {
    rejectionReason;
}
__decorate([
    ApiProperty({ example: 'Documents are incomplete or unreadable. Please re-upload valid certificates.' }),
    IsNotEmpty({ message: 'Rejection reason is required.' }),
    IsString(),
    MinLength(10, { message: 'Rejection reason must be at least 10 characters long.' }),
    __metadata("design:type", String)
], RejectPharmacyDto.prototype, "rejectionReason", void 0);
//# sourceMappingURL=reject-pharmacy.dto.js.map