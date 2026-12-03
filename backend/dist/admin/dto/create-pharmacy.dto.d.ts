export declare class CreatePharmacyDto {
    pharmacyName: string;
    phoneNumber: string;
    email: string;
    tin: string;
    locationAddress?: string;
    verificationStatus?: 'APPROVED' | 'PENDING';
    password: string;
}
