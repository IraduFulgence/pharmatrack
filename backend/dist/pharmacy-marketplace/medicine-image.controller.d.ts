import { UploadService } from '../upload/upload.service.js';
import { PharmacyMarketplaceService } from './pharmacy-marketplace.service.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
export declare class MedicineImageController {
    private readonly uploadService;
    private readonly marketplaceService;
    constructor(uploadService: UploadService, marketplaceService: PharmacyMarketplaceService);
    private checkAllowed;
    uploadMedicineImage(user: JwtPayload, medicineId: number, file: Express.Multer.File): Promise<{
        success: boolean;
        message: string;
        data: {
            medicineId: number;
            imagePath: string;
            previousImageRemoved: boolean;
        };
    }>;
    replaceMedicineImage(user: JwtPayload, medicineId: number, file: Express.Multer.File): Promise<{
        success: boolean;
        message: string;
        data: {
            medicineId: number;
            imagePath: string;
            previousImageRemoved: boolean;
        };
    }>;
}
