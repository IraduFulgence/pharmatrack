import { PatientsService } from './patients.service.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
import { NearbyPharmaciesDto } from './dto/nearby-pharmacies.dto.js';
import { SearchMedicineDto } from './dto/search-medicine.dto.js';
export declare class PatientsController {
    private readonly patientsService;
    constructor(patientsService: PatientsService);
    searchMedicines(dto: SearchMedicineDto): Promise<{
        success: boolean;
        message: string;
        data: {
            medicine: any;
            pharmacies: any[];
        }[];
    }>;
    getNearbyPharmacies(dto: NearbyPharmaciesDto): Promise<{
        success: boolean;
        message: string;
        count: number;
        pharmacies: any[];
    }>;
    startChat(user: JwtPayload, pharmacyId: number): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    getPatientChats(user: JwtPayload): Promise<{
        success: boolean;
        message: string;
        count: number;
        data: any[];
    }>;
    getPatientChatMessages(user: JwtPayload, chatId: number): Promise<{
        success: boolean;
        message: string;
        count: number;
        conversation: any;
        data: any[];
    }>;
    sendPatientChatMessage(user: JwtPayload, chatId: number, message: string): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    editPatientChatMessage(user: JwtPayload, chatId: number, messageId: number, message: string): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
}
