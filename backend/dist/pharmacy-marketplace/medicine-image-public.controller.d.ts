import type { Response } from 'express';
import { UploadService } from '../upload/upload.service.js';
export declare class MedicineImagePublicController {
    private readonly uploadService;
    constructor(uploadService: UploadService);
    getImage(medicineId: number, res: Response): Promise<void>;
}
