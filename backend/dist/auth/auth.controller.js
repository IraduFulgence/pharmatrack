var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import 'multer';
import { Controller, Post, Get, Body, HttpCode, HttpStatus, UseGuards, UseInterceptors, UploadedFiles, BadRequestException, Res, Param, NotFoundException, } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiConsumes, } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { AuthService } from './auth.service.js';
import { RegisterPatientDto } from './dto/register-patient.dto.js';
import { RegisterPharmacyDto } from './dto/register-pharmacy.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { UploadService } from '../upload/upload.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import fs from 'node:fs';
import path from 'node:path';
let AuthController = class AuthController {
    authService;
    uploadService;
    constructor(authService, uploadService) {
        this.authService = authService;
        this.uploadService = uploadService;
    }
    async registerPatient(dto) {
        return this.authService.registerPatient(dto);
    }
    async registerPharmacy(dto, files) {
        let pharmacyCertPath = null;
        let rdbCertPath = null;
        const tempFiles = files || {};
        const pharmacyCertFile = tempFiles.pharmacyCertificate?.[0];
        const rdbCertFile = tempFiles.rdbCertificate?.[0];
        const result = await this.authService.registerPharmacy(dto, null, null);
        const pharmacyId = result.data?.id;
        if (pharmacyId) {
            if (pharmacyCertFile) {
                pharmacyCertPath = await this.uploadService.savePharmacyDocument(pharmacyCertFile, pharmacyId, 'pharmacy-certificate');
            }
            if (rdbCertFile) {
                rdbCertPath = await this.uploadService.savePharmacyDocument(rdbCertFile, pharmacyId, 'rdb-certificate');
            }
            if (pharmacyCertPath || rdbCertPath) {
                await this.uploadService.updatePharmacyDocumentPaths(pharmacyId, pharmacyCertPath, rdbCertPath);
            }
        }
        return result;
    }
    async login(dto) {
        return this.authService.login(dto);
    }
    async forgotPassword(dto) {
        return this.authService.forgotPassword(dto);
    }
    async resetPassword(dto) {
        return this.authService.resetPassword(dto);
    }
    async getProfile(user) {
        return this.authService.getProfile(user.sub, user.role);
    }
    async getMyDocument(user, type, res) {
        if (type !== 'pharmacy' && type !== 'rdb') {
            throw new BadRequestException('Invalid document type.');
        }
        const filePath = await this.authService.getMyDocumentPath(user.sub, type);
        if (!filePath) {
            throw new NotFoundException('Document path not found in database.');
        }
        const cleanPath = filePath.startsWith('/') ? filePath.slice(1) : filePath;
        const absolutePath = path.resolve(cleanPath);
        if (!fs.existsSync(absolutePath)) {
            console.error(`File missing on disk at: ${absolutePath}`);
            throw new NotFoundException('Document file not found on disk.');
        }
        res.sendFile(absolutePath);
    }
};
__decorate([
    Post('register/patient'),
    HttpCode(HttpStatus.CREATED),
    ApiOperation({ summary: 'Register a new patient account' }),
    SwaggerResponse({
        status: 201,
        description: 'Patient account created successfully.',
    }),
    SwaggerResponse({ status: 400, description: 'Validation failed.' }),
    SwaggerResponse({ status: 409, description: 'Duplicate patient data (National ID, email, or phone).' }),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [RegisterPatientDto]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "registerPatient", null);
__decorate([
    Post('register/pharmacy'),
    HttpCode(HttpStatus.CREATED),
    UseInterceptors(FileFieldsInterceptor([
        { name: 'pharmacyCertificate', maxCount: 1 },
        { name: 'rdbCertificate', maxCount: 1 },
    ], {
        limits: {
            fileSize: (Number(process.env.MAX_FILE_SIZE_MB) || 5) * 1024 * 1024,
        },
        fileFilter: (_req, file, cb) => {
            const allowed = ['application/pdf', 'image/jpeg', 'image/png'];
            if (allowed.includes(file.mimetype)) {
                cb(null, true);
            }
            else {
                cb(new BadRequestException('Only PDF, JPEG, and PNG files are allowed.'), false);
            }
        },
    })),
    ApiConsumes('multipart/form-data'),
    ApiOperation({ summary: 'Register a new pharmacy account with TIN and documents' }),
    SwaggerResponse({
        status: 201,
        description: 'Pharmacy account created successfully.',
    }),
    SwaggerResponse({ status: 400, description: 'Validation failed.' }),
    SwaggerResponse({ status: 409, description: 'Duplicate pharmacy data (email, phone, or TIN).' }),
    __param(0, Body()),
    __param(1, UploadedFiles()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [RegisterPharmacyDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "registerPharmacy", null);
__decorate([
    Post('login'),
    HttpCode(HttpStatus.OK),
    UseGuards(ThrottlerGuard),
    Throttle({ default: { limit: 10, ttl: 60000 } }),
    ApiOperation({ summary: 'Unified login for patients, pharmacies, and admins (email or phone number)' }),
    SwaggerResponse({ status: 200, description: 'Login successful.' }),
    SwaggerResponse({ status: 400, description: 'Validation failed.' }),
    SwaggerResponse({ status: 401, description: 'Invalid credentials.' }),
    SwaggerResponse({ status: 403, description: 'Account inactive or suspended.' }),
    SwaggerResponse({ status: 429, description: 'Too many requests.' }),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [LoginDto]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "login", null);
__decorate([
    Post('forgot-password'),
    HttpCode(HttpStatus.OK),
    UseGuards(ThrottlerGuard),
    Throttle({ default: { limit: 5, ttl: 60000 } }),
    ApiOperation({ summary: 'Request password reset email link' }),
    SwaggerResponse({
        status: 200,
        description: 'If an account exists, a password reset link has been sent.',
    }),
    SwaggerResponse({ status: 400, description: 'Validation failed.' }),
    SwaggerResponse({ status: 429, description: 'Too many requests.' }),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ForgotPasswordDto]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "forgotPassword", null);
__decorate([
    Post('reset-password'),
    HttpCode(HttpStatus.OK),
    ApiOperation({ summary: 'Reset password using token received via email' }),
    SwaggerResponse({
        status: 200,
        description: 'Password has been reset successfully.',
    }),
    SwaggerResponse({ status: 400, description: 'Invalid or expired token / validation error.' }),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ResetPasswordDto]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "resetPassword", null);
__decorate([
    Get('profile'),
    UseGuards(JwtAuthGuard),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Get authenticated user profile (JWT protected)' }),
    SwaggerResponse({ status: 200, description: 'Profile retrieved successfully.' }),
    SwaggerResponse({ status: 401, description: 'Unauthorized or token expired.' }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "getProfile", null);
__decorate([
    Get('profile/documents/:type'),
    UseGuards(JwtAuthGuard),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Download my own pharmacy document' }),
    __param(0, CurrentUser()),
    __param(1, Param('type')),
    __param(2, Res()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "getMyDocument", null);
AuthController = __decorate([
    ApiTags('Authentication'),
    Controller('api/auth'),
    __metadata("design:paramtypes", [AuthService,
        UploadService])
], AuthController);
export { AuthController };
//# sourceMappingURL=auth.controller.js.map