export declare class RegisterSalePatientDto {
    fullName: string;
    phoneNumber?: string;
    nationalId?: string;
    email?: string;
    dateOfBirth?: string;
    gender?: 'Male' | 'Female' | 'Other';
    address?: string;
    providerId?: number;
    insuranceCardNumber?: string;
}
