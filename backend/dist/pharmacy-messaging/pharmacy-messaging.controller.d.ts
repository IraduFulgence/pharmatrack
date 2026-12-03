import { PharmacyMessagingService } from './pharmacy-messaging.service.js';
import { SendPharmacyMessageDto } from './dto/send-pharmacy-message.dto.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
export declare class PharmacyMessagingController {
    private readonly messagingService;
    constructor(messagingService: PharmacyMessagingService);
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
    sendMessage(user: JwtPayload, chatId: number, dto: SendPharmacyMessageDto): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
}
