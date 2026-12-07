import crypto from 'node:crypto';
import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { DatabaseService } from '../database/database.service.js';
import { MailService } from '../mail/mail.service.js';
import type { RegisterPatientDto } from './dto/register-patient.dto.js';
import type { RegisterPharmacyDto } from './dto/register-pharmacy.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import type { CompletePatientProfileDto } from './dto/complete-patient-profile.dto.js';
import { GoogleIdTokenVerifier } from './google-id-token.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { UserRole } from '../common/interfaces/jwt-payload.interface.js';
import {
  MIN_SELF_REGISTRATION_AGE,
  ageOn,
  birthYearFromRwandanNid,
  birthdayAtAge,
  isRealDate,
  todayIso,
} from '../common/utils/age.js';

export function calculateAge(dob: string | Date): number {
  // Strings are calendar dates; Date objects (from pg) are read in local server time.
  const iso = typeof dob === 'string' ? dob.slice(0, 10) : formatDate(dob);
  return ageOn(iso, todayIso());
}

/** Columns needed to sign a patient in (see patientSession). */
const PATIENT_SESSION_COLUMNS =
  'patient_id, full_name, email, phone_number, is_active, google_sub IS NOT NULL AS google_linked, date_of_birth, gender, household_role';

/**
 * Accounts created with Google start with only a name and email; they are complete once date
 * of birth, phone, gender and household role are added. Other accounts count as complete
 * (children added by a family manager have no phone or household role, and that's fine).
 */
export function isPatientProfileComplete(p: {
  google_linked?: boolean | null;
  date_of_birth?: unknown;
  phone_number?: string | null;
  gender?: string | null;
  household_role?: string | null;
}): boolean {
  if (!p.google_linked) return true;
  return !!(p.date_of_birth && p.phone_number && p.gender && p.household_role);
}

export function formatDate(date: string | Date): string {
  if (date instanceof Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (typeof date === 'string') {
    return date.split('T')[0];
  }
  return String(date);
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly googleVerifier: GoogleIdTokenVerifier,
  ) {}

  /**
   * Register a new patient account with dateOfBirth and calculated updated age.
   * Email and National ID are optional.
   */
  async registerPatient(dto: RegisterPatientDto): Promise<ApiResponse> {
    const { fullName, dateOfBirth, phoneNumber, gender, password, householdRole } = dto;

    // Normalize optional fields — empty strings become null
    const cleanEmail = dto.email?.trim().toLowerCase() || null;
    const cleanNationalId = dto.nationalId?.trim() || null;
    const cleanPhone = phoneNumber.trim();

    // 1. Date of birth: real, in the past, 18+ and matching the National ID's birth year.
    const calculatedAge = this.validateBirthDetails(dateOfBirth, cleanNationalId);

    // 2. Check for duplicate National ID (only if provided)
    if (cleanNationalId) {
      const existingNid = await this.db.query(
        'SELECT patient_id FROM public.patients WHERE national_id = $1 LIMIT 1',
        [cleanNationalId],
      );
      if (existingNid.rows.length > 0) {
        throw new ConflictException('A patient with this National ID already exists.');
      }
    }

    // 3. Check for duplicate Email (only if provided — across patients and pharmacies)
    if (cleanEmail) {
      const existingEmailPatient = await this.db.query(
        'SELECT patient_id FROM public.patients WHERE LOWER(email) = $1 LIMIT 1',
        [cleanEmail],
      );
      const existingEmailPharmacy = await this.db.query(
        'SELECT pharmacy_id FROM public.pharmacies WHERE LOWER(email) = $1 LIMIT 1',
        [cleanEmail],
      );
      if (existingEmailPatient.rows.length > 0 || existingEmailPharmacy.rows.length > 0) {
        throw new ConflictException('An account with this email already exists.');
      }
    }

    // 4. Check for duplicate Phone Number (across patients and pharmacies)
    const existingPhonePatient = await this.db.query(
      'SELECT patient_id FROM public.patients WHERE phone_number = $1 LIMIT 1',
      [cleanPhone],
    );
    const existingPhonePharmacy = await this.db.query(
      'SELECT pharmacy_id FROM public.pharmacies WHERE phone_number = $1 LIMIT 1',
      [cleanPhone],
    );
    if (existingPhonePatient.rows.length > 0 || existingPhonePharmacy.rows.length > 0) {
      throw new ConflictException('An account with this phone number already exists.');
    }

    // 5. Secure password hashing using bcrypt
    const passwordHash = await bcrypt.hash(password, 10);

    try {
      const result = await this.db.query(
        `INSERT INTO public.patients 
          (national_id, full_name, age, date_of_birth, phone_number, email, gender, password_hash, is_active, household_role)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, $9)
         RETURNING patient_id, national_id, full_name, age, to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth, phone_number, email, gender, household_role`,
        [cleanNationalId, fullName.trim(), calculatedAge, dateOfBirth, cleanPhone, cleanEmail, gender, passwordHash, householdRole],
      );

      const patient = result.rows[0];

      return {
        success: true,
        message: 'Patient account created successfully.',
        data: {
          id: Number(patient.patient_id),
          nationalId: patient.national_id || null,
          fullName: patient.full_name,
          dateOfBirth: patient.date_of_birth ? formatDate(patient.date_of_birth) : dateOfBirth,
          age: calculatedAge,
          phoneNumber: patient.phone_number,
          email: patient.email || null,
          gender: patient.gender,
          householdRole: patient.household_role ?? householdRole,
          canManageFamily: ['FAMILY_HEAD', 'SPOUSE'].includes(patient.household_role ?? householdRole),
          role: 'PATIENT',
        },
      };
    } catch (error: any) {
      if (error.code === '23505') {
        if (error.constraint?.includes('national_id')) {
          throw new ConflictException('A patient with this National ID already exists.');
        }
        if (error.constraint?.includes('email')) {
          throw new ConflictException('An account with this email already exists.');
        }
        if (error.constraint?.includes('phone_number')) {
          throw new ConflictException('An account with this phone number already exists.');
        }
        throw new ConflictException('An account with these details already exists.');
      }
      this.logger.error(`Error registering patient: ${error.message}`);
      throw error;
    }
  }

  /**
   * Register a new pharmacy account with TIN and optional document uploads
   */
  async registerPharmacy(
    dto: RegisterPharmacyDto,
    pharmacyCertificatePath?: string | null,
    rdbCertificatePath?: string | null,
  ): Promise<ApiResponse> {
    const { pharmacyName, phoneNumber, email, tin, password, locationAddress, latitude, longitude } = dto;
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phoneNumber.trim();
    const cleanTin = tin.trim();
    const cleanAddress = locationAddress ? locationAddress.trim() : null;
    const parsedLat = latitude !== undefined && latitude !== null ? Number(latitude) : null;
    const parsedLng = longitude !== undefined && longitude !== null ? Number(longitude) : null;

    // 1. Check for duplicate Email (across pharmacies and patients)
    const existingEmailPharmacy = await this.db.query(
      'SELECT pharmacy_id FROM public.pharmacies WHERE LOWER(email) = $1 LIMIT 1',
      [cleanEmail],
    );
    const existingEmailPatient = await this.db.query(
      'SELECT patient_id FROM public.patients WHERE LOWER(email) = $1 LIMIT 1',
      [cleanEmail],
    );
    if (existingEmailPharmacy.rows.length > 0 || existingEmailPatient.rows.length > 0) {
      throw new ConflictException('An account with this email already exists.');
    }

    // 2. Check for duplicate Phone Number (across pharmacies and patients)
    const existingPhonePharmacy = await this.db.query(
      'SELECT pharmacy_id FROM public.pharmacies WHERE phone_number = $1 LIMIT 1',
      [cleanPhone],
    );
    const existingPhonePatient = await this.db.query(
      'SELECT patient_id FROM public.patients WHERE phone_number = $1 LIMIT 1',
      [cleanPhone],
    );
    if (existingPhonePharmacy.rows.length > 0 || existingPhonePatient.rows.length > 0) {
      throw new ConflictException('An account with this phone number already exists.');
    }

    // 3. Check for duplicate TIN
    const existingTin = await this.db.query(
      'SELECT pharmacy_id FROM public.pharmacies WHERE tin = $1 LIMIT 1',
      [cleanTin],
    );
    if (existingTin.rows.length > 0) {
      throw new ConflictException('A pharmacy with this TIN already exists.');
    }

    // 4. Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    try {
      // 5. Use transaction to insert into both pharmacies and pharmacy_users
      const pharmacy = await this.db.transaction(async (client) => {
        const pharmResult = await client.query(
          `INSERT INTO public.pharmacies 
            (pharmacy_name, phone_number, email, tin, location_address, latitude, longitude, pharmacy_certificate_path, rdb_certificate_path, verification_status, password_hash, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'PENDING', $10, true)
           RETURNING pharmacy_id, pharmacy_name, phone_number, email, tin, location_address, latitude, longitude, verification_status`,
          [
            pharmacyName.trim(),
            cleanPhone,
            cleanEmail,
            cleanTin,
            cleanAddress,
            parsedLat,
            parsedLng,
            pharmacyCertificatePath || null,
            rdbCertificatePath || null,
            passwordHash,
          ],
        );

        const newPharmacy = pharmResult.rows[0];

        // Also associate a PHARMACY_ADMIN in pharmacy_users for existing system consistency
        await client.query(
          `INSERT INTO public.pharmacy_users 
            (pharmacy_id, full_name, email, phone_number, password_hash, role, is_active)
           VALUES ($1, $2, $3, $4, $5, 'PHARMACY_ADMIN', true)`,
          [newPharmacy.pharmacy_id, pharmacyName.trim(), cleanEmail, cleanPhone, passwordHash],
        );

        return newPharmacy;
      });

      return {
        success: true,
        message: 'Pharmacy account created successfully. Your account is pending verification.',
        data: {
          id: Number(pharmacy.pharmacy_id),
          pharmacyName: pharmacy.pharmacy_name,
          phoneNumber: pharmacy.phone_number,
          email: pharmacy.email,
          tin: pharmacy.tin,
          locationAddress: pharmacy.location_address || null,
          latitude: pharmacy.latitude ? Number(pharmacy.latitude) : null,
          longitude: pharmacy.longitude ? Number(pharmacy.longitude) : null,
          verificationStatus: pharmacy.verification_status,
          role: 'PHARMACY',
        },
      };
    } catch (error: any) {
      if (error.code === '23505') {
        if (error.constraint?.includes('email')) {
          throw new ConflictException('An account with this email already exists.');
        }
        if (error.constraint?.includes('phone_number')) {
          throw new ConflictException('An account with this phone number already exists.');
        }
        if (error.constraint?.includes('tin')) {
          throw new ConflictException('A pharmacy with this TIN already exists.');
        }
        throw new ConflictException('An account with these details already exists.');
      }
      this.logger.error(`Error registering pharmacy: ${error.message}`);
      throw error;
    }
  }

  /**
   * Unified Login for Patients, Pharmacies, and Admins (Email or Phone Number)
   */
  async login(dto: LoginDto): Promise<ApiResponse> {
    const identifier = dto.identifier.trim();
    const cleanEmail = identifier.toLowerCase();

    // Look up all four kinds of account at once: one wait for the database instead of up to
    // four in a row. They are still checked below in the same order (patient, pharmacy staff,
    // pharmacy, admin), so the same account wins as before.
    const lookupParams = [cleanEmail, identifier];
    const [patientResult, pharmacyUserResult, pharmacyResult, adminResult] = await Promise.all([
      this.db.query(
        `SELECT patient_id, full_name, email, phone_number, password_hash, is_active,
                google_sub IS NOT NULL AS google_linked, date_of_birth, gender, household_role
         FROM public.patients
         WHERE LOWER(email) = $1 OR phone_number = $2
         ORDER BY (password_hash IS NULL), patient_id
         LIMIT 1`,
        lookupParams,
      ),
      this.db.query(
        `SELECT pu.pharmacy_user_id, pu.pharmacy_id, pu.full_name, pu.email, pu.phone_number, pu.password_hash, pu.role, pu.is_active,
                p.pharmacy_name, p.is_active AS pharmacy_is_active, p.verification_status
         FROM public.pharmacy_users pu
         JOIN public.pharmacies p ON p.pharmacy_id = pu.pharmacy_id
         WHERE (pu.email IS NOT NULL AND LOWER(pu.email) = $1) OR (pu.phone_number IS NOT NULL AND pu.phone_number = $2)
         LIMIT 1`,
        lookupParams,
      ),
      this.db.query(
        `SELECT pharmacy_id, pharmacy_name, email, phone_number, password_hash, is_active, verification_status
         FROM public.pharmacies
         WHERE LOWER(email) = $1 OR phone_number = $2
         LIMIT 1`,
        lookupParams,
      ),
      this.db.query(
        `SELECT admin_id, full_name, email, phone_number, password_hash, is_active, must_change_password
         FROM public.admins
         WHERE LOWER(email) = $1 OR phone_number = $2
         LIMIT 1`,
        lookupParams,
      ),
    ]);

    // 1. Patient account
    if (patientResult.rows.length > 0) {
      const patient = patientResult.rows[0];

      if (patient.password_hash) {
        const isMatch = await bcrypt.compare(dto.password, patient.password_hash);
        if (isMatch) {
          return this.patientSession(patient);
        }
      }
    }

    // 2. Pharmacy staff account (Pharmacy Administrator, Pharmacist, Sales Officer)
    if (pharmacyUserResult.rows.length > 0) {
      const pUser = pharmacyUserResult.rows[0];

      if (pUser.password_hash) {
        const isMatch = await bcrypt.compare(dto.password, pUser.password_hash);
        if (isMatch) {
          if (!pUser.is_active) {
            throw new ForbiddenException('Account not authorized, suspended, or awaiting activation.');
          }
          if (!pUser.pharmacy_is_active) {
            throw new ForbiddenException('Your pharmacy account is suspended or inactive.');
          }

          // Record the login without making the user wait for it.
          this.db
            .query('UPDATE public.pharmacy_users SET last_login_at = CURRENT_TIMESTAMP WHERE pharmacy_user_id = $1', [
              pUser.pharmacy_user_id,
            ])
            .catch((err: Error) => this.logger.warn(`Could not record last login: ${err.message}`));

          const rawRole = pUser.role === 'OWNER' ? 'PHARMACY_ADMIN' : pUser.role;
          const role = (rawRole || 'PHARMACY_ADMIN') as UserRole;

          const token = this.jwtService.sign({
            sub: Number(pUser.pharmacy_user_id),
            pharmacyId: Number(pUser.pharmacy_id),
            pharmacyUserId: Number(pUser.pharmacy_user_id),
            email: pUser.email || '',
            phoneNumber: pUser.phone_number,
            role,
          });

          let redirectTo = '/pharmacy/dashboard';
          //if (role === 'PHARMACIST') redirectTo = '/pharmacist/dashboard';
          if (role === 'PHARMACIST' || role === 'SALES_OFFICER') redirectTo = '/staff/dashboard';

          return {
            success: true,
            message: 'Login successful.',
            data: {
              token,
              user: {
                id: Number(pUser.pharmacy_user_id),
                pharmacyUserId: Number(pUser.pharmacy_user_id),
                pharmacyId: Number(pUser.pharmacy_id),
                pharmacyName: pUser.pharmacy_name,
                fullName: pUser.full_name,
                email: pUser.email,
                phoneNumber: pUser.phone_number,
                role,
                verificationStatus: pUser.verification_status || 'PENDING',
              },
              redirectTo,
            },
          };
        }
      }
    }

    // 3. Fallback: direct pharmacy account (from pharmacies table)
    if (pharmacyResult.rows.length > 0) {
      const pharmacy = pharmacyResult.rows[0];

      if (pharmacy.password_hash) {
        const isMatch = await bcrypt.compare(dto.password, pharmacy.password_hash);
        if (isMatch) {
          if (!pharmacy.is_active) {
            throw new ForbiddenException('Account not authorized, suspended, or awaiting approval.');
          }

          const token = this.jwtService.sign({
            sub: Number(pharmacy.pharmacy_id),
            pharmacyId: Number(pharmacy.pharmacy_id),
            email: pharmacy.email,
            phoneNumber: pharmacy.phone_number,
            role: 'PHARMACY',
          });

          return {
            success: true,
            message: 'Login successful.',
            data: {
              token,
              user: {
                id: Number(pharmacy.pharmacy_id),
                pharmacyId: Number(pharmacy.pharmacy_id),
                pharmacyName: pharmacy.pharmacy_name,
                email: pharmacy.email,
                phoneNumber: pharmacy.phone_number,
                role: 'PHARMACY',
                verificationStatus: pharmacy.verification_status || 'PENDING',
              },
              redirectTo: '/pharmacy/dashboard',
            },
          };
        }
      }
    }

    // 4. Admin account
    if (adminResult.rows.length > 0) {
      const admin = adminResult.rows[0];

      if (admin.password_hash) {
        const isMatch = await bcrypt.compare(dto.password, admin.password_hash);
        if (isMatch) {
          if (!admin.is_active) {
            throw new ForbiddenException('Account not authorized, suspended, or awaiting approval.');
          }

          const token = this.jwtService.sign({
            sub: Number(admin.admin_id),
            email: admin.email,
            phoneNumber: admin.phone_number,
            role: 'ADMIN',
            mustChangePassword: admin.must_change_password,
          });

          return {
            success: true,
            message: 'Login successful.',
            data: {
              token,
              user: {
                id: Number(admin.admin_id),
                fullName: admin.full_name,
                email: admin.email,
                phoneNumber: admin.phone_number,
                role: 'ADMIN',
                mustChangePassword: admin.must_change_password,
              },
              redirectTo: '/admin/dashboard',
            },
          };
        }
      }
    }

    // 4. Fallback: Generic error message to prevent account enumeration
    throw new UnauthorizedException('Invalid credentials.');
  }

  // ---------------------------------------------------------------
  // Patient sessions and Google sign-in
  // ---------------------------------------------------------------

  /** Token and user details returned after any successful patient sign-in. */
  private patientSession(patient: any, message = 'Login successful.'): ApiResponse {
    if (!patient.is_active) {
      throw new ForbiddenException('Account not authorized, suspended, or awaiting approval.');
    }

    const token = this.jwtService.sign({
      sub: Number(patient.patient_id),
      email: patient.email,
      phoneNumber: patient.phone_number,
      role: 'PATIENT',
    });

    return {
      success: true,
      message,
      data: {
        token,
        user: {
          id: Number(patient.patient_id),
          fullName: patient.full_name,
          email: patient.email,
          phoneNumber: patient.phone_number,
          role: 'PATIENT',
          profileComplete: isPatientProfileComplete(patient),
        },
        redirectTo: '/patient/dashboard',
      },
    };
  }

  /**
   * The "connect Google" token only proves that someone signed in to this Google account a
   * few minutes ago. It is signed with its own secret, so it can never pass as a login token.
   */
  private googleLinkSecret(): string {
    return `${process.env.JWT_SECRET || 'pharmatrack-dev-secret'}:google-link`;
  }

  /**
   * Sign in with a Google ID token (patients only).
   * - Google account already connected: signed in.
   * - Email matches an existing patient account: they must enter that account's password once
   *   to connect Google (our sign-up never verified emails, so the email alone proves nothing).
   * - Otherwise: a new patient account is created; date of birth, phone, gender and household
   *   role are asked before the first order.
   */
  async googleSignIn(idToken: string): Promise<ApiResponse> {
    const google = await this.googleVerifier.verify(idToken);

    const linked = await this.db.query(
      `SELECT ${PATIENT_SESSION_COLUMNS} FROM public.patients WHERE google_sub = $1 LIMIT 1`,
      [google.sub],
    );
    if (linked.rows.length > 0) return this.patientSession(linked.rows[0]);

    const [patientByEmail, staffByEmail] = await Promise.all([
      this.db.query(
        `SELECT ${PATIENT_SESSION_COLUMNS}, google_sub, password_hash IS NOT NULL AS has_password
         FROM public.patients WHERE LOWER(email) = $1 LIMIT 1`,
        [google.email],
      ),
      this.db.query(
        `SELECT 1 FROM public.pharmacies WHERE LOWER(email) = $1
         UNION ALL SELECT 1 FROM public.pharmacy_users WHERE email IS NOT NULL AND LOWER(email) = $1
         UNION ALL SELECT 1 FROM public.admins WHERE LOWER(email) = $1
         LIMIT 1`,
        [google.email],
      ),
    ]);

    if (patientByEmail.rows.length > 0) {
      const existing = patientByEmail.rows[0];
      if (existing.google_sub) {
        throw new ConflictException('The PharmaTrack account with this email is connected to a different Google account.');
      }
      if (!existing.is_active) {
        throw new ForbiddenException('Account not authorized, suspended, or awaiting approval.');
      }
      if (!existing.has_password) {
        throw new ConflictException('An account with this email already exists. Contact PharmaTrack support to connect it to Google.');
      }
      const linkToken = this.jwtService.sign(
        { purpose: 'google-link', patientId: Number(existing.patient_id), googleSub: google.sub, email: google.email },
        { secret: this.googleLinkSecret(), expiresIn: '10m' },
      );
      return {
        success: true,
        message: 'This email already has a PharmaTrack account. Enter its password to connect Google.',
        data: { linkRequired: true, linkToken, email: google.email },
      };
    }

    if (staffByEmail.rows.length > 0) {
      throw new ConflictException('This email belongs to a pharmacy or admin account. Google sign-in is for patients only.');
    }

    try {
      const created = await this.db.query(
        `INSERT INTO public.patients (full_name, email, google_sub, is_active)
         VALUES ($1, $2, $3, true)
         RETURNING ${PATIENT_SESSION_COLUMNS}`,
        [google.name || google.email.split('@')[0], google.email, google.sub],
      );
      return this.patientSession(created.rows[0], 'Account created.');
    } catch (error: any) {
      if (error.code === '23505') {
        // Signed in twice at the same moment: the other request created the account.
        const again = await this.db.query(
          `SELECT ${PATIENT_SESSION_COLUMNS} FROM public.patients WHERE google_sub = $1 LIMIT 1`,
          [google.sub],
        );
        if (again.rows.length > 0) return this.patientSession(again.rows[0]);
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }
  }

  /** Connect Google to an existing patient account, after checking that account's password. */
  async googleLink(linkToken: string, password: string): Promise<ApiResponse> {
    let claims: { purpose?: string; patientId?: number; googleSub?: string; email?: string };
    try {
      claims = await this.jwtService.verifyAsync(linkToken, { secret: this.googleLinkSecret() });
    } catch {
      throw new UnauthorizedException('This Google sign-in has expired. Please sign in with Google again.');
    }
    if (claims.purpose !== 'google-link' || !claims.patientId || !claims.googleSub || !claims.email) {
      throw new UnauthorizedException('This Google sign-in has expired. Please sign in with Google again.');
    }

    const res = await this.db.query(
      `SELECT ${PATIENT_SESSION_COLUMNS}, google_sub, password_hash
       FROM public.patients WHERE patient_id = $1`,
      [claims.patientId],
    );
    const patient = res.rows[0];
    if (!patient?.password_hash || !(await bcrypt.compare(password || '', patient.password_hash))) {
      throw new UnauthorizedException('Incorrect password.');
    }
    if (String(patient.email || '').toLowerCase() !== claims.email
      || (patient.google_sub && patient.google_sub !== claims.googleSub)) {
      throw new ConflictException('This account changed in the meantime. Please sign in with Google again.');
    }

    try {
      await this.db.query(
        `UPDATE public.patients SET google_sub = $2, updated_at = CURRENT_TIMESTAMP
         WHERE patient_id = $1 AND (google_sub IS NULL OR google_sub = $2)`,
        [claims.patientId, claims.googleSub],
      );
    } catch (error: any) {
      if (error.code === '23505') {
        throw new ConflictException('This Google account is already connected to another PharmaTrack account.');
      }
      throw error;
    }
    return this.patientSession({ ...patient, google_linked: true }, 'Google is now connected to your account.');
  }

  /**
   * First-time details for an account created with Google: date of birth (18+), phone, gender,
   * household role and, optionally, National ID. Same rules as signing up with a password.
   */
  async completePatientProfile(patientId: number, dto: CompletePatientProfileDto): Promise<ApiResponse> {
    const cleanNationalId = dto.nationalId?.trim() || null;
    const cleanPhone = dto.phoneNumber.trim();
    const calculatedAge = this.validateBirthDetails(dto.dateOfBirth, cleanNationalId);

    const current = await this.db.query(
      'SELECT date_of_birth, national_id FROM public.patients WHERE patient_id = $1',
      [patientId],
    );
    if (current.rows.length === 0) throw new UnauthorizedException('User account no longer exists.');
    if (current.rows[0].date_of_birth) {
      throw new BadRequestException('Your profile is already complete. To correct your date of birth, contact PharmaTrack support.');
    }
    const nationalId = current.rows[0].national_id ? null : cleanNationalId;

    const [phoneTaken, nidTaken] = await Promise.all([
      this.db.query(
        `SELECT 1 FROM public.patients WHERE phone_number = $1 AND patient_id <> $2
         UNION ALL SELECT 1 FROM public.pharmacies WHERE phone_number = $1
         LIMIT 1`,
        [cleanPhone, patientId],
      ),
      nationalId
        ? this.db.query('SELECT 1 FROM public.patients WHERE national_id = $1 AND patient_id <> $2 LIMIT 1', [nationalId, patientId])
        : Promise.resolve({ rows: [] as unknown[] }),
    ]);
    if (phoneTaken.rows.length > 0) throw new ConflictException('An account with this phone number already exists.');
    if (nidTaken.rows.length > 0) throw new ConflictException('A patient with this National ID already exists.');

    try {
      await this.db.query(
        `UPDATE public.patients
         SET date_of_birth = $2, age = $3, phone_number = $4, gender = $5, household_role = $6,
             national_id = COALESCE(national_id, $7), updated_at = CURRENT_TIMESTAMP
         WHERE patient_id = $1 AND date_of_birth IS NULL`,
        [patientId, dto.dateOfBirth, calculatedAge, cleanPhone, dto.gender, dto.householdRole, nationalId],
      );
    } catch (error: any) {
      if (error.code === '23505') {
        if (error.constraint?.includes('national_id')) throw new ConflictException('A patient with this National ID already exists.');
        throw new ConflictException('An account with this phone number already exists.');
      }
      throw error;
    }

    const profile = await this.getProfile(patientId, 'PATIENT');
    return { ...profile, message: 'Your profile is complete.' };
  }

  /**
   * Date of birth rules for a patient's own account: a real past date, 18 or older, and the
   * same birth year as a Rwandan National ID. Returns the age.
   */
  private validateBirthDetails(dateOfBirth: string, cleanNationalId: string | null): number {
    // Compared as calendar dates in Rwanda's time zone.
    const today = todayIso();
    if (!isRealDate(dateOfBirth)) {
      throw new BadRequestException({
        success: false,
        message: 'Validation failed.',
        errors: { dateOfBirth: 'Date of birth must be a real calendar date.' },
      });
    }

    if (dateOfBirth > today) {
      throw new BadRequestException({
        success: false,
        message: 'Validation failed.',
        errors: {
          dateOfBirth: 'Date of birth cannot be in the future.',
        },
      });
    }

    const calculatedAge = ageOn(dateOfBirth, today);
    if (calculatedAge < 0 || calculatedAge > 130) {
      throw new BadRequestException({
        success: false,
        message: 'Validation failed.',
        errors: {
          dateOfBirth: 'Date of birth must correspond to a valid human age (between 0 and 130 years).',
        },
      });
    }

    if (calculatedAge < MIN_SELF_REGISTRATION_AGE) {
      const eligibleOn = birthdayAtAge(dateOfBirth, MIN_SELF_REGISTRATION_AGE);
      throw new BadRequestException({
        success: false,
        message: `You must be at least ${MIN_SELF_REGISTRATION_AGE} years old to create a PharmaTrack account.`,
        errors: {
          dateOfBirth: `You must be at least ${MIN_SELF_REGISTRATION_AGE} to register. You can register from ${eligibleOn}; until then a parent or guardian can add you to their family.`,
        },
      });
    }

    // A Rwandan National ID carries the birth year; it must match the date of birth.
    const nidBirthYear = birthYearFromRwandanNid(cleanNationalId);
    if (nidBirthYear !== null && nidBirthYear !== Number(dateOfBirth.slice(0, 4))) {
      throw new BadRequestException({
        success: false,
        message: 'Validation failed.',
        errors: {
          dateOfBirth: `Your National ID shows ${nidBirthYear} as your birth year. Check your date of birth or National ID.`,
        },
      });
    }
    return calculatedAge;
  }

  /**
   * Request password reset link (sends email with secret reset token)
   */
  async forgotPassword(dto: ForgotPasswordDto): Promise<ApiResponse> {
    const cleanEmail = dto.email.trim().toLowerCase();

    // 1. Search in patients
    const patientResult = await this.db.query(
      'SELECT patient_id, full_name, email FROM public.patients WHERE LOWER(email) = $1 LIMIT 1',
      [cleanEmail],
    );

    // 2. Search in pharmacies
    const pharmacyResult = await this.db.query(
      'SELECT pharmacy_id, pharmacy_name, email FROM public.pharmacies WHERE LOWER(email) = $1 LIMIT 1',
      [cleanEmail],
    );

    let userType: 'PATIENT' | 'PHARMACY' | 'ADMIN' | null = null;
    let userId: number | null = null;
    let recipientName = '';

    if (patientResult.rows.length > 0) {
      userType = 'PATIENT';
      userId = Number(patientResult.rows[0].patient_id);
      recipientName = patientResult.rows[0].full_name;
    } else if (pharmacyResult.rows.length > 0) {
      userType = 'PHARMACY';
      userId = Number(pharmacyResult.rows[0].pharmacy_id);
      recipientName = pharmacyResult.rows[0].pharmacy_name;
    } else {
      // 3. Search in admins
      const adminResult = await this.db.query(
        'SELECT admin_id, full_name, email FROM public.admins WHERE LOWER(email) = $1 LIMIT 1',
        [cleanEmail],
      );
      if (adminResult.rows.length > 0) {
        userType = 'ADMIN';
        userId = Number(adminResult.rows[0].admin_id);
        recipientName = adminResult.rows[0].full_name;
      }
    }

    if (userType && userId) {
      // Generate a cryptographically secure random token (64 hex characters)
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiration

      // Invalidate existing unused tokens for this email
      await this.db.query(
        'UPDATE public.password_resets SET used = true WHERE LOWER(email) = $1 AND used = false',
        [cleanEmail],
      );

      // Store hashed token
      await this.db.query(
        `INSERT INTO public.password_resets 
          (email, user_type, user_id, token_hash, expires_at, used)
         VALUES ($1, $2, $3, $4, $5, false)`,
        [cleanEmail, userType, userId, tokenHash, expiresAt],
      );

      // Send email via MailService (non-blocking)
      this.mailService
        .sendPasswordResetEmail(cleanEmail, recipientName, rawToken)
        .catch((err) => {
          this.logger.error(`Error sending password reset email to ${cleanEmail}: ${err.message}`);
        });
    }

    // Always return generic message to prevent account enumeration
    return {
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.',
    };
  }

  /**
   * Reset password using the verified reset token
   */
  async resetPassword(dto: ResetPasswordDto): Promise<ApiResponse> {
    const rawToken = dto.token.trim();
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Query valid, unused, unexpired reset token
    const result = await this.db.query(
      `SELECT reset_id, email, user_type, user_id, expires_at 
       FROM public.password_resets 
       WHERE token_hash = $1 AND used = false AND expires_at > NOW() 
       LIMIT 1`,
      [tokenHash],
    );

    if (result.rows.length === 0) {
      throw new BadRequestException({
        success: false,
        message: 'Invalid or expired password reset token.',
      });
    }

    const resetRecord = result.rows[0];
    const newPasswordHash = await bcrypt.hash(dto.newPassword, 10);

    if (resetRecord.user_type === 'PATIENT') {
      await this.db.query(
        'UPDATE public.patients SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE patient_id = $2',
        [newPasswordHash, resetRecord.user_id],
      );
    } else if (resetRecord.user_type === 'PHARMACY') {
      await this.db.transaction(async (client) => {
        await client.query(
          'UPDATE public.pharmacies SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE pharmacy_id = $2',
          [newPasswordHash, resetRecord.user_id],
        );
        await client.query(
          'UPDATE public.pharmacy_users SET password_hash = $1 WHERE pharmacy_id = $2',
          [newPasswordHash, resetRecord.user_id],
        );
      });
    } else if (resetRecord.user_type === 'ADMIN') {
      await this.db.query(
        'UPDATE public.admins SET password_hash = $1, must_change_password = false, updated_at = CURRENT_TIMESTAMP WHERE admin_id = $2',
        [newPasswordHash, resetRecord.user_id],
      );
    }

    // Mark the reset token as used
    await this.db.query(
      'UPDATE public.password_resets SET used = true WHERE reset_id = $1',
      [resetRecord.reset_id],
    );

    return {
      success: true,
      message: 'Password has been reset successfully.',
    };
  }

  async getMyDocumentPath(pharmacyId: number, type: string): Promise<string | null> {
    const column = type === 'pharmacy' ? 'pharmacy_certificate_path' : 'rdb_certificate_path';
    const result = await this.db.query(
      `SELECT ${column} FROM public.pharmacies WHERE pharmacy_id = $1`,
      [pharmacyId],
    );
    if (result.rows.length === 0) {
      throw new UnauthorizedException('Pharmacy not found.');
    }
    return result.rows[0][column] || null;
  }

  /**
   * Helper to retrieve user profile for token verification with updated age
   */
  async getProfile(userId: number, role: UserRole): Promise<ApiResponse> {
    if (role === 'PATIENT') {
      const result = await this.db.query(
        `SELECT patient_id, national_id, full_name, age, to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth, phone_number, email, gender, is_active, created_at,
                household_role, google_sub IS NOT NULL AS google_linked, password_hash IS NOT NULL AS has_password
         FROM public.patients
         WHERE patient_id = $1`,
        [userId],
      );
      if (result.rows.length === 0) {
        throw new UnauthorizedException('User account no longer exists.');
      }
      const p = result.rows[0];
      const dynamicAge = p.date_of_birth ? calculateAge(p.date_of_birth) : p.age != null ? Number(p.age) : null;
      const dobFormatted = p.date_of_birth ? formatDate(p.date_of_birth) : null;

      return {
        success: true,
        message: 'Profile retrieved successfully.',
        data: {
          id: Number(p.patient_id),
          nationalId: p.national_id || null,
          fullName: p.full_name,
          dateOfBirth: dobFormatted,
          age: dynamicAge,
          phoneNumber: p.phone_number,
          email: p.email || null,
          gender: p.gender,
          householdRole: p.household_role || null,
          canManageFamily: ['FAMILY_HEAD', 'SPOUSE'].includes(p.household_role),
          googleLinked: !!p.google_linked,
          hasPassword: !!p.has_password,
          profileComplete: isPatientProfileComplete(p),
          role: 'PATIENT',
        },
      };
    } else if (role === 'ADMIN') {
      const result = await this.db.query(
        `SELECT admin_id, full_name, phone_number, email, is_active, must_change_password, role, created_at 
         FROM public.admins 
         WHERE admin_id = $1`,
        [userId],
      );
      if (result.rows.length === 0) {
        throw new UnauthorizedException('Admin account no longer exists.');
      }
      const a = result.rows[0];
      return {
        success: true,
        message: 'Profile retrieved successfully.',
        data: {
          id: Number(a.admin_id),
          fullName: a.full_name,
          phoneNumber: a.phone_number,
          email: a.email,
          mustChangePassword: a.must_change_password,
          role: 'ADMIN',
        },
      };
    } else if (role === 'PHARMACY_ADMIN' || role === 'PHARMACIST' || role === 'SALES_OFFICER') {
      const result = await this.db.query(
        `SELECT pu.pharmacy_user_id, pu.pharmacy_id, pu.full_name, pu.email, pu.phone_number, pu.role, pu.is_active,
                p.pharmacy_name, p.location_address, p.latitude, p.longitude, p.tin, p.verification_status, p.is_active AS pharmacy_is_active
         FROM public.pharmacy_users pu
         JOIN public.pharmacies p ON p.pharmacy_id = pu.pharmacy_id
         WHERE pu.pharmacy_user_id = $1`,
        [userId],
      );
      if (result.rows.length === 0) {
        throw new UnauthorizedException('Staff account no longer exists.');
      }
      const u = result.rows[0];
      return {
        success: true,
        message: 'Profile retrieved successfully.',
        data: {
          id: Number(u.pharmacy_user_id),
          pharmacyUserId: Number(u.pharmacy_user_id),
          pharmacyId: Number(u.pharmacy_id),
          pharmacyName: u.pharmacy_name,
          fullName: u.full_name,
          phoneNumber: u.phone_number,
          email: u.email,
          role: u.role,
          isActive: u.is_active,
          pharmacyAddress: u.location_address,
          latitude: u.latitude ? Number(u.latitude) : null,
          longitude: u.longitude ? Number(u.longitude) : null,
          verificationStatus: u.verification_status,
        },
      };
    } else {
      const result = await this.db.query(
        `SELECT 
           pharmacy_id, 
           pharmacy_name, 
           phone_number, 
           email, 
           location_address, 
           latitude,
           longitude,
           tin, 
           verification_status, 
           verified_at,
           is_active, 
           created_at,
           pharmacy_certificate_path,   
           rdb_certificate_path         
         FROM public.pharmacies 
         WHERE pharmacy_id = $1`,
        [userId],
      );
      if (result.rows.length === 0) {
        throw new UnauthorizedException('Pharmacy account no longer exists.');
      }
      const ph = result.rows[0];
      return {
        success: true,
        message: 'Profile retrieved successfully.',
        data: {
          id: Number(ph.pharmacy_id),
          pharmacyName: ph.pharmacy_name,
          phoneNumber: ph.phone_number,
          email: ph.email,
          locationAddress: ph.location_address || null,
          latitude: ph.latitude ? Number(ph.latitude) : null,
          longitude: ph.longitude ? Number(ph.longitude) : null,
          tin: ph.tin || null,
          verificationStatus: ph.verification_status || 'PENDING',
          verifiedAt: ph.verified_at || null,
          isActive: ph.is_active,
          
          hasPharmacyCertificate: !!ph.pharmacy_certificate_path,
          hasRdbCertificate: !!ph.rdb_certificate_path,
          role: 'PHARMACY',
        },
      };
    }
  }
}
