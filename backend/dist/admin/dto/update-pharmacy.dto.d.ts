export declare class UpdatePharmacyDto {
    pharmacyName?: string;
    phoneNumber?: string;
    email?: string;
    tin?: string;
    locationAddress?: string;
    latitude?: number;
    longitude?: number;
    verificationStatus?: 'APPROVED' | 'PENDING' | 'REJECTED';
    isActive?: boolean;
}
