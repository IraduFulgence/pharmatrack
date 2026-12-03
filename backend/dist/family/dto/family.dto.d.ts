export declare const MEMBER_RELATIONSHIPS: readonly ["SPOUSE", "CHILD", "PARENT", "SIBLING", "OTHER"];
export type MemberRelationship = (typeof MEMBER_RELATIONSHIPS)[number];
export declare class CreateFamilyDto {
    familyName?: string;
}
export declare class AddDependentDto {
    fullName: string;
    dateOfBirth: string;
    gender: 'Male' | 'Female' | 'Other';
    relationship: MemberRelationship;
    phoneNumber?: string;
    nationalId?: string;
}
export declare class UpdateDependentDto {
    fullName?: string;
    dateOfBirth?: string;
    gender?: 'Male' | 'Female' | 'Other';
    relationship?: MemberRelationship;
    phoneNumber?: string;
    nationalId?: string;
}
export declare class InviteMemberDto {
    identifier: string;
    relationship: MemberRelationship;
}
