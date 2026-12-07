import 'multer';
import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
  Res,
  Param,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse as SwaggerResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiParam,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { AuthService } from './auth.service.js';
import { RegisterPatientDto } from './dto/register-patient.dto.js';
import { RegisterPharmacyDto } from './dto/register-pharmacy.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { GoogleLinkDto, GoogleSignInDto } from './dto/google-sign-in.dto.js';
import { CompletePatientProfileDto } from './dto/complete-patient-profile.dto.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UploadService } from '../upload/upload.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import  fs from 'node:fs';
import type { Response } from 'express';
import path from 'node:path';
@ApiTags('Authentication')
@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly uploadService: UploadService,
  ) {}

  @Post('register/patient')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new patient account' })
  @SwaggerResponse({
    status: 201,
    description: 'Patient account created successfully.',
  })
  @SwaggerResponse({ status: 400, description: 'Validation failed.' })
  @SwaggerResponse({ status: 409, description: 'Duplicate patient data (National ID, email, or phone).' })
  async registerPatient(@Body() dto: RegisterPatientDto): Promise<ApiResponse> {
    return this.authService.registerPatient(dto);
  }

  @Post('register/pharmacy')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'pharmacyCertificate', maxCount: 1 },
        { name: 'rdbCertificate', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: (Number(process.env.MAX_FILE_SIZE_MB) || 5) * 1024 * 1024,
        },
        fileFilter: (_req: any, file: any, cb: any) => {
          const allowed = ['application/pdf', 'image/jpeg', 'image/png'];
          if (allowed.includes(file.mimetype)) {
            cb(null, true);
          } else {
            cb(new BadRequestException('Only PDF, JPEG, and PNG files are allowed.'), false);
          }
        },
      },
    ),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Register a new pharmacy account with TIN and documents' })
  @SwaggerResponse({
    status: 201,
    description: 'Pharmacy account created successfully.',
  })
  @SwaggerResponse({ status: 400, description: 'Validation failed.' })
  @SwaggerResponse({ status: 409, description: 'Duplicate pharmacy data (email, phone, or TIN).' })
  async registerPharmacy(
    @Body() dto: RegisterPharmacyDto,
    @UploadedFiles()
    files?: {
      pharmacyCertificate?: Express.Multer.File[];
      rdbCertificate?: Express.Multer.File[];
    },
  ): Promise<ApiResponse> {
    // First register pharmacy to get the ID, then save files
    // We need the pharmacy to exist for the upload directory, so we do a two-step:
    // 1. Register pharmacy (get ID)
    // 2. Save files and update paths
    let pharmacyCertPath: string | null = null;
    let rdbCertPath: string | null = null;

    // Save files temporarily to a temp pharmacy ID, then link
    const tempFiles = files || {};
    const pharmacyCertFile = tempFiles.pharmacyCertificate?.[0];
    const rdbCertFile = tempFiles.rdbCertificate?.[0];

    // Register pharmacy first without file paths
    const result = await this.authService.registerPharmacy(dto, null, null);

    // Now save files if provided
    const pharmacyId = (result.data as any)?.id;
    if (pharmacyId) {
      if (pharmacyCertFile) {
        pharmacyCertPath = await this.uploadService.savePharmacyDocument(
          pharmacyCertFile,
          pharmacyId,
          'pharmacy-certificate',
        );
      }
      if (rdbCertFile) {
        rdbCertPath = await this.uploadService.savePharmacyDocument(
          rdbCertFile,
          pharmacyId,
          'rdb-certificate',
        );
      }

      // Update pharmacy record with file paths
      if (pharmacyCertPath || rdbCertPath) {
        await this.uploadService.updatePharmacyDocumentPaths(
          pharmacyId,
          pharmacyCertPath,
          rdbCertPath,
        );
      }
    }

    return result;
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Unified login for patients, pharmacies, and admins (email or phone number)' })
  @SwaggerResponse({ status: 200, description: 'Login successful.' })
  @SwaggerResponse({ status: 400, description: 'Validation failed.' })
  @SwaggerResponse({ status: 401, description: 'Invalid credentials.' })
  @SwaggerResponse({ status: 403, description: 'Account inactive or suspended.' })
  @SwaggerResponse({ status: 429, description: 'Too many requests.' })
  async login(@Body() dto: LoginDto): Promise<ApiResponse> {
    return this.authService.login(dto);
  }

  @Post('google')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Sign in (or sign up) a patient with a Google ID token',
    description:
      'Returns a session like /login. If the email belongs to an existing patient account, returns '
      + '{ linkRequired: true, linkToken } instead: send it with that account\'s password to /google/link.',
  })
  @SwaggerResponse({ status: 200, description: 'Signed in, or a password is needed to connect Google.' })
  @SwaggerResponse({ status: 401, description: 'The Google token is invalid or expired.' })
  @SwaggerResponse({ status: 409, description: 'The email belongs to a pharmacy/admin account or another Google account.' })
  async google(@Body() dto: GoogleSignInDto): Promise<ApiResponse> {
    return this.authService.googleSignIn(dto.idToken);
  }

  @Post('google/link')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Connect Google to an existing patient account by entering its password' })
  @SwaggerResponse({ status: 200, description: 'Google connected; signed in.' })
  @SwaggerResponse({ status: 401, description: 'Wrong password, or the link token expired.' })
  async googleLink(@Body() dto: GoogleLinkDto): Promise<ApiResponse> {
    return this.authService.googleLink(dto.linkToken, dto.password);
  }

  @Post('complete-profile')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PATIENT')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add date of birth, phone, gender and household role to an account created with Google' })
  @SwaggerResponse({ status: 200, description: 'Profile completed.' })
  @SwaggerResponse({ status: 400, description: 'Validation failed, under 18, or already complete.' })
  async completeProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CompletePatientProfileDto,
  ): Promise<ApiResponse> {
    if (user.actedBy) {
      throw new ForbiddenException('Switch back to your own account to change these details.');
    }
    return this.authService.completePatientProfile(Number(user.sub), dto);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Request password reset email link' })
  @SwaggerResponse({
    status: 200,
    description: 'If an account exists, a password reset link has been sent.',
  })
  @SwaggerResponse({ status: 400, description: 'Validation failed.' })
  @SwaggerResponse({ status: 429, description: 'Too many requests.' })
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<ApiResponse> {
    return this.authService.forgotPassword(dto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password using token received via email' })
  @SwaggerResponse({
    status: 200,
    description: 'Password has been reset successfully.',
  })
  @SwaggerResponse({ status: 400, description: 'Invalid or expired token / validation error.' })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<ApiResponse> {
    return this.authService.resetPassword(dto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user profile (JWT protected)' })
  @SwaggerResponse({ status: 200, description: 'Profile retrieved successfully.' })
  @SwaggerResponse({ status: 401, description: 'Unauthorized or token expired.' })
  async getProfile(@CurrentUser() user: JwtPayload): Promise<ApiResponse> {
    return this.authService.getProfile(user.sub, user.role);
  }
  
@Get('profile/documents/:type')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Download my own pharmacy document' })
  async getMyDocument(
    @CurrentUser() user: JwtPayload,
    @Param('type') type: string,
    @Res() res: Response,
  ) {
    if (type !== 'pharmacy' && type !== 'rdb') {
      throw new BadRequestException('Invalid document type.');
    }

    // Fetch path from DB
    const filePath = await this.authService.getMyDocumentPath(user.sub, type);
    if (!filePath) {
      throw new NotFoundException('Document path not found in database.');
    }

   
    const cleanPath = filePath.startsWith('/') ? filePath.slice(1) : filePath;
    const absolutePath = path.resolve(cleanPath);

    // Check if file exists
    if (!fs.existsSync(absolutePath)) {
      console.error(`File missing on disk at: ${absolutePath}`);
      throw new NotFoundException('Document file not found on disk.');
    }

    // Stream the file
    res.sendFile(absolutePath);
  }
}
