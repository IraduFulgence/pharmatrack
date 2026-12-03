export declare const STAFF_ROLES: readonly ["PHARMACIST", "SALES_OFFICER"];
export type StaffRole = typeof STAFF_ROLES[number];
export declare class CreateStaffDto {
    fullName: string;
    phoneNumber: string;
    email?: string;
    role: StaffRole;
}
