import 'multer';
import { AuthService } from './auth.service.js';
import { RegisterPatientDto } from './dto/register-patient.dto.js';
import { RegisterPharmacyDto } from './dto/register-pharmacy.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { GoogleLinkDto, GoogleSignInDto } from './dto/google-sign-in.dto.js';
import { CompletePatientProfileDto } from './dto/complete-patient-profile.dto.js';
import { UploadService } from '../upload/upload.service.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { Response } from 'express';
export declare class AuthController {
    private readonly authService;
    private readonly uploadService;
    constructor(authService: AuthService, uploadService: UploadService);
    registerPatient(dto: RegisterPatientDto): Promise<ApiResponse>;
    registerPharmacy(dto: RegisterPharmacyDto, files?: {
        pharmacyCertificate?: Express.Multer.File[];
        rdbCertificate?: Express.Multer.File[];
    }): Promise<ApiResponse>;
    login(dto: LoginDto): Promise<ApiResponse>;
    google(dto: GoogleSignInDto): Promise<ApiResponse>;
    googleLink(dto: GoogleLinkDto): Promise<ApiResponse>;
    completeProfile(user: JwtPayload, dto: CompletePatientProfileDto): Promise<ApiResponse>;
    forgotPassword(dto: ForgotPasswordDto): Promise<ApiResponse>;
    resetPassword(dto: ResetPasswordDto): Promise<ApiResponse>;
    getProfile(user: JwtPayload): Promise<ApiResponse>;
    getMyDocument(user: JwtPayload, type: string, res: Response): Promise<void>;
}
