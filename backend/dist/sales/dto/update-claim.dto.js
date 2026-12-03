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
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';
export const CLAIM_STATUSES = [
    'PENDING',
    'SUBMITTED',
    'APPROVED',
    'PARTIALLY_PAID',
    'PAID',
    'REJECTED',
];
export class UpdateClaimDto {
    claimStatus;
    approvedAmount;
    paidAmount;
    paymentReference;
    rejectionReason;
    notes;
}
__decorate([
    ApiProperty({
        example: 'APPROVED',
        enum: CLAIM_STATUSES,
        description: 'Updated claim status',
    }),
    IsNotEmpty({ message: 'claimStatus is required.' }),
    IsIn(CLAIM_STATUSES, {
        message: `claimStatus must be one of: ${CLAIM_STATUSES.join(', ')}.`,
    }),
    __metadata("design:type", String)
], UpdateClaimDto.prototype, "claimStatus", void 0);
__decorate([
    ApiPropertyOptional({
        example: 3750,
        description: 'Approved amount confirmed by the insurance company in RWF',
    }),
    IsOptional(),
    Type(() => Number),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], UpdateClaimDto.prototype, "approvedAmount", void 0);
__decorate([
    ApiPropertyOptional({
        example: 3750,
        description: 'Actual payment amount received from the insurance company in RWF',
    }),
    IsOptional(),
    Type(() => Number),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], UpdateClaimDto.prototype, "paidAmount", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'MMI-SETTLE-7890',
        description: 'Payment reference or bank transfer reference for insurance disbursement',
    }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], UpdateClaimDto.prototype, "paymentReference", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'Non-formulary medicine not covered under scheme',
        description: 'Reason for rejection if claim was rejected by insurer',
    }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], UpdateClaimDto.prototype, "rejectionReason", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Settlement confirmed via Bank of Kigali transfer.' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], UpdateClaimDto.prototype, "notes", void 0);
//# sourceMappingURL=update-claim.dto.js.map