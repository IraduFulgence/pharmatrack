export declare class CreatePatientDto {
    nationalId?: string;
    fullName: string;
    dateOfBirth: string;
    phoneNumber: string;
    email?: string;
    gender: 'Male' | 'Female' | 'Other';
    password: string;
}
