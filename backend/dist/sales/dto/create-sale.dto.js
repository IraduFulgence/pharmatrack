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
import { IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min, ValidateNested, } from 'class-validator';
import { Type } from 'class-transformer';
export const PAYMENT_CATEGORIES = ['PRIVATE', 'INSURANCE'];
export const PAYMENT_METHODS = [
    'CASH',
    'MOBILE_MONEY',
    'CARD',
    'BANK_TRANSFER',
];
export class SaleItemDto {
    inventoryId;
    quantity;
    isInsuranceCovered = true;
    customCoveragePercentage;
    packagingName;
    packageQuantity;
    unitsPerPackage;
}
__decorate([
    ApiProperty({ example: 1, description: 'Inventory batch ID (inventory_id)' }),
    Type(() => Number),
    IsInt({ message: 'inventoryId must be an integer.' }),
    Min(1, { message: 'inventoryId must be a positive integer.' }),
    __metadata("design:type", Number)
], SaleItemDto.prototype, "inventoryId", void 0);
__decorate([
    ApiProperty({ example: 2, description: 'Quantity to dispense' }),
    Type(() => Number),
    IsInt({ message: 'quantity must be an integer.' }),
    Min(1, { message: 'quantity must be at least 1.' }),
    __metadata("design:type", Number)
], SaleItemDto.prototype, "quantity", void 0);
__decorate([
    ApiPropertyOptional({
        example: true,
        description: 'Whether this medicine is covered under patient insurance policy',
        default: true,
    }),
    IsOptional(),
    IsBoolean(),
    __metadata("design:type", Boolean)
], SaleItemDto.prototype, "isInsuranceCovered", void 0);
__decorate([
    ApiPropertyOptional({
        example: 75.0,
        description: 'Optional custom coverage percentage for this specific medicine',
    }),
    IsOptional(),
    Type(() => Number),
    IsNumber({}, { message: 'customCoveragePercentage must be a number.' }),
    Min(0, { message: 'customCoveragePercentage cannot be negative.' }),
    __metadata("design:type", Number)
], SaleItemDto.prototype, "customCoveragePercentage", void 0);
__decorate([
    ApiPropertyOptional({ example: 'Carton', description: 'Selected packaging unit (e.g. Carton, Box, Tablet)' }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], SaleItemDto.prototype, "packagingName", void 0);
__decorate([
    ApiPropertyOptional({ example: 2, description: 'Number of packages to sell' }),
    IsOptional(),
    Type(() => Number),
    IsInt({ message: 'packageQuantity must be an integer.' }),
    Min(1, { message: 'packageQuantity must be at least 1.' }),
    __metadata("design:type", Number)
], SaleItemDto.prototype, "packageQuantity", void 0);
__decorate([
    ApiPropertyOptional({ example: 100, description: 'Base units per package (conversion factor)' }),
    IsOptional(),
    Type(() => Number),
    IsInt({ message: 'unitsPerPackage must be an integer.' }),
    Min(1, { message: 'unitsPerPackage must be at least 1.' }),
    __metadata("design:type", Number)
], SaleItemDto.prototype, "unitsPerPackage", void 0);
export class CreateSaleDto {
    paymentCategory;
    paymentMethod;
    items;
    amountPaid;
    patientId;
    customerName;
    customerPhone;
    prescriptionId;
    prescriptionReference;
    marketplaceOrderId;
    providerId;
    insuranceCardNumber;
    discountAmount = 0;
    paymentReference;
    notes;
}
__decorate([
    ApiProperty({
        example: 'PRIVATE',
        enum: PAYMENT_CATEGORIES,
        description: 'Payment category: PRIVATE or INSURANCE',
    }),
    IsNotEmpty({ message: 'paymentCategory is required.' }),
    IsIn(PAYMENT_CATEGORIES, {
        message: `paymentCategory must be one of: ${PAYMENT_CATEGORIES.join(', ')}.`,
    }),
    __metadata("design:type", String)
], CreateSaleDto.prototype, "paymentCategory", void 0);
__decorate([
    ApiProperty({
        example: 'CASH',
        enum: PAYMENT_METHODS,
        description: 'Payment method used for the patient contribution',
    }),
    IsNotEmpty({ message: 'paymentMethod is required.' }),
    IsIn(PAYMENT_METHODS, {
        message: `paymentMethod must be one of: ${PAYMENT_METHODS.join(', ')}.`,
    }),
    __metadata("design:type", String)
], CreateSaleDto.prototype, "paymentMethod", void 0);
__decorate([
    ApiProperty({
        type: [SaleItemDto],
        description: 'List of medicines and quantities to sell',
    }),
    IsArray({ message: 'items must be an array.' }),
    ValidateNested({ each: true }),
    Type(() => SaleItemDto),
    __metadata("design:type", Array)
], CreateSaleDto.prototype, "items", void 0);
__decorate([
    ApiPropertyOptional({
        example: 5000,
        description: 'Amount paid by patient at point of sale (RWF)',
    }),
    IsOptional(),
    Type(() => Number),
    IsNumber({}, { message: 'amountPaid must be a number.' }),
    Min(0, { message: 'amountPaid cannot be negative.' }),
    __metadata("design:type", Number)
], CreateSaleDto.prototype, "amountPaid", void 0);
__decorate([
    ApiPropertyOptional({
        example: 1,
        description: 'Registered patient ID (optional for walk-in)',
    }),
    IsOptional(),
    Type(() => Number),
    IsInt({ message: 'patientId must be an integer.' }),
    __metadata("design:type", Number)
], CreateSaleDto.prototype, "patientId", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'Jean Paul Habimana',
        description: 'Customer or patient name (used for walk-ins or receipt)',
    }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateSaleDto.prototype, "customerName", void 0);
__decorate([
    ApiPropertyOptional({
        example: '+250788123456',
        description: 'Customer phone number',
    }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateSaleDto.prototype, "customerPhone", void 0);
__decorate([
    ApiPropertyOptional({
        example: 1,
        description: 'Associated prescription ID if sale is fulfilling a prescription',
    }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    __metadata("design:type", Number)
], CreateSaleDto.prototype, "prescriptionId", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'RX-2026-000123',
        description: 'Prescription number or hospital SMS code. Required when any item is prescription-only. ' +
            'If it is not yet in PharmaTrack it is recorded as a new prescription for the patient.',
    }),
    IsOptional(),
    IsString(),
    MaxLength(100, { message: 'prescriptionReference cannot exceed 100 characters.' }),
    __metadata("design:type", String)
], CreateSaleDto.prototype, "prescriptionReference", void 0);
__decorate([
    ApiPropertyOptional({
        example: 12,
        description: 'Marketplace order this sale fulfils. The order is marked COMPLETED with the sale.',
    }),
    IsOptional(),
    Type(() => Number),
    IsInt({ message: 'marketplaceOrderId must be an integer.' }),
    Min(1, { message: 'marketplaceOrderId must be a positive integer.' }),
    __metadata("design:type", Number)
], CreateSaleDto.prototype, "marketplaceOrderId", void 0);
__decorate([
    ApiPropertyOptional({
        example: 1,
        description: 'Insurance provider ID (required if paymentCategory is INSURANCE)',
    }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    __metadata("design:type", Number)
], CreateSaleDto.prototype, "providerId", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'RAMA-987654321',
        description: 'Patient insurance membership card number (required if paymentCategory is INSURANCE)',
    }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateSaleDto.prototype, "insuranceCardNumber", void 0);
__decorate([
    ApiPropertyOptional({
        example: 0,
        description: 'Authorized discount amount in RWF',
        default: 0,
    }),
    IsOptional(),
    Type(() => Number),
    IsNumber(),
    Min(0),
    __metadata("design:type", Number)
], CreateSaleDto.prototype, "discountAmount", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'MOMO-REF-123456',
        description: 'Transaction reference code for mobile money or card payments',
    }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateSaleDto.prototype, "paymentReference", void 0);
__decorate([
    ApiPropertyOptional({
        example: 'Patient requested generic substitution.',
        description: 'Pharmacist dispensing notes',
    }),
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateSaleDto.prototype, "notes", void 0);
export class VerifyPrescriptionDto {
    prescriptionReference;
    patientId;
    items;
}
__decorate([
    ApiProperty({ example: 'RX-2026-000123', description: 'Prescription number or hospital SMS code' }),
    IsNotEmpty({ message: 'prescriptionReference is required.' }),
    IsString(),
    MaxLength(100, { message: 'prescriptionReference cannot exceed 100 characters.' }),
    __metadata("design:type", String)
], VerifyPrescriptionDto.prototype, "prescriptionReference", void 0);
__decorate([
    ApiPropertyOptional({ example: 1, description: 'Patient the medicine is being dispensed to' }),
    IsOptional(),
    Type(() => Number),
    IsInt({ message: 'patientId must be an integer.' }),
    __metadata("design:type", Number)
], VerifyPrescriptionDto.prototype, "patientId", void 0);
__decorate([
    ApiProperty({ type: [SaleItemDto], description: 'Cart items to check against the prescription' }),
    IsArray({ message: 'items must be an array.' }),
    ValidateNested({ each: true }),
    Type(() => SaleItemDto),
    __metadata("design:type", Array)
], VerifyPrescriptionDto.prototype, "items", void 0);
//# sourceMappingURL=create-sale.dto.js.map