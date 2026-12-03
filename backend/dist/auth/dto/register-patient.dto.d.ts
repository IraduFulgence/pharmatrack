export declare const HOUSEHOLD_ROLES: readonly ["FAMILY_HEAD", "SPOUSE", "OTHER_ADULT"];
export type HouseholdRole = (typeof HOUSEHOLD_ROLES)[number];
export declare class RegisterPatientDto {
    nationalId?: string;
    fullName: string;
    dateOfBirth: string;
    phoneNumber: string;
    email?: string;
    gender: 'Male' | 'Female' | 'Other';
    householdRole: HouseholdRole;
    password: string;
}
