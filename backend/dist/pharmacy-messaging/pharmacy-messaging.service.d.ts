import { DatabaseService } from '../database/database.service.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
export declare class PharmacyMessagingService {
    private readonly db;
    constructor(db: DatabaseService);
    private getStaff;
    getConversations(user: JwtPayload): Promise<{
        success: boolean;
        message: string;
        data: {
            pharmacyId: number;
            staff: {
                pharmacyUserId: number;
                name: any;
                email: any;
            };
            conversations: any[];
        };
    }>;
    getConversationMessages(user: JwtPayload, chatId: number): Promise<{
        success: boolean;
        message: string;
        data: {
            chatId: number;
            conversation: any;
            messages: any[];
        };
    }>;
    sendMessage(user: JwtPayload, chatId: number, message: string): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
}
