import 'multer';
import { DatabaseService } from '../database/database.service.js';
export declare class UploadService {
    private readonly db;
    private readonly logger;
    private readonly uploadDir;
    private readonly maxMedicineImageSize;
    private readonly medicineImageTypes;
    constructor(db: DatabaseService);
    savePharmacyDocument(file: Express.Multer.File, pharmacyId: number, docType: string): Promise<string>;
    updatePharmacyDocumentPaths(pharmacyId: number, pharmacyCertificatePath: string | null, rdbCertificatePath: string | null): Promise<void>;
    replaceMedicineImage(medicineId: number, file: Express.Multer.File): Promise<{
        medicineId: number;
        imagePath: string;
        previousImageRemoved: boolean;
    }>;
    savePrescriptionImage(patientId: number, file: Express.Multer.File): Promise<string>;
    resolveStoredFile(storedPath: string | null | undefined, area: 'medicine-images' | 'prescriptions'): string | null;
    removeStoredFile(storedPath: string, area: 'medicine-images' | 'prescriptions'): Promise<void>;
    getMedicineImagePath(medicineId: number): Promise<string | null>;
    private validateMedicineImage;
    private deleteMedicineImage;
    private deleteFileIfExists;
    private getExtFromMime;
    getAbsolutePath(relativePath: string): string;
}
