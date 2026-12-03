export declare const CLAIM_STATUSES: readonly ["PENDING", "SUBMITTED", "APPROVED", "PARTIALLY_PAID", "PAID", "REJECTED"];
export type ClaimStatus = typeof CLAIM_STATUSES[number];
export declare class UpdateClaimDto {
    claimStatus: ClaimStatus;
    approvedAmount?: number;
    paidAmount?: number;
    paymentReference?: string;
    rejectionReason?: string;
    notes?: string;
}
