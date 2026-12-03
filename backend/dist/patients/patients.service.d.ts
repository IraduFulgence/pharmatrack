import { DatabaseService } from '../database/database.service.js';
export declare class PatientsService {
    private readonly db;
    constructor(db: DatabaseService);
    searchMedicines(name: string): Promise<{
        success: boolean;
        message: string;
        data: {
            medicine: any;
            pharmacies: any[];
        }[];
    }>;
    getNearbyPharmacies(latitude: string, longitude: string, medicineId?: string): Promise<{
        success: boolean;
        message: string;
        count: number;
        pharmacies: any[];
    }>;
    startChat(patientUserId: number, pharmacyId: number): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    getPatientChats(patientUserId: number): Promise<{
        success: boolean;
        message: string;
        count: number;
        data: any[];
    }>;
    getPatientChatMessages(patientUserId: number, chatId: number): Promise<{
        success: boolean;
        message: string;
        count: number;
        conversation: any;
        data: any[];
    }>;
    sendPatientChatMessage(patientUserId: number, patientEmail: string, chatId: number, message: string): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
    editPatientChatMessage(patientUserId: number, chatId: number, messageId: number, message: string): Promise<{
        success: boolean;
        message: string;
        data: any;
    }>;
}
