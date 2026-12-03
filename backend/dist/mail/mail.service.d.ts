export declare class MailService {
    private readonly logger;
    private transporter;
    constructor();
    sendPasswordResetEmail(to: string, recipientName: string, resetToken: string): Promise<boolean>;
    sendStaffInvitationEmail(to: string, recipientName: string, pharmacyName: string, role: string, activationCode: string, activationToken: string): Promise<boolean>;
}
