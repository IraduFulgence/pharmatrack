import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service.js';
import { MailService } from '../mail/mail.service.js';
import type { RegisterPatientDto } from './dto/register-patient.dto.js';
import type { RegisterPharmacyDto } from './dto/register-pharmacy.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { UserRole } from '../common/interfaces/jwt-payload.interface.js';
export declare function calculateAge(dob: string | Date): number;
export declare function formatDate(date: string | Date): string;
export declare class AuthService {
    private readonly db;
    private readonly jwtService;
    private readonly mailService;
    private readonly logger;
    constructor(db: DatabaseService, jwtService: JwtService, mailService: MailService);
    registerPatient(dto: RegisterPatientDto): Promise<ApiResponse>;
    registerPharmacy(dto: RegisterPharmacyDto, pharmacyCertificatePath?: string | null, rdbCertificatePath?: string | null): Promise<ApiResponse>;
    login(dto: LoginDto): Promise<ApiResponse>;
    forgotPassword(dto: ForgotPasswordDto): Promise<ApiResponse>;
    resetPassword(dto: ResetPasswordDto): Promise<ApiResponse>;
    getMyDocumentPath(pharmacyId: number, type: string): Promise<string | null>;
    getProfile(userId: number, role: UserRole): Promise<ApiResponse>;
}
