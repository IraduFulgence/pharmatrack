export interface ReceiptData {
    pharmacy: {
        name: string;
        phone: string;
        email: string;
        tin?: string;
        address?: string;
    };
    receiptNumber: string;
    transactionDate: string;
    pharmacistName: string;
    customer: {
        name: string;
        phone?: string;
        type: string;
    };
    paymentCategory: 'PRIVATE' | 'INSURANCE';
    insurance?: {
        providerName: string;
        providerCode: string;
        cardNumber: string;
        claimNumber?: string;
    };
    items: Array<{
        medicineName: string;
        strength?: string;
        dosageForm?: string;
        batchNumber: string;
        expiryDate?: string;
        quantity: number;
        unitPrice: number;
        subtotal: number;
        packagingName?: string;
        packageQuantity?: number;
        unitsPerPackage?: number;
        isInsuranceCovered: boolean;
        coveragePercentage: number;
        insuranceContribution: number;
        patientContribution: number;
    }>;
    financials: {
        grossTotal: number;
        discountAmount: number;
        netTotal: number;
        insuranceContribution: number;
        patientContribution: number;
        amountPaid: number;
        outstandingBalance: number;
        changeAmount: number;
        currency: string;
    };
    paymentMethod: string;
    paymentReference?: string;
    paymentStatus: string;
    saleStatus: string;
    prescriptionReference?: string;
}
export declare function formatRwf(amount: number): string;
export declare function generateHtmlReceipt(data: ReceiptData): string;
