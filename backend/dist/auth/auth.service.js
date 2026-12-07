var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var AuthService_1;
import crypto from 'node:crypto';
import { Injectable, ConflictException, UnauthorizedException, ForbiddenException, BadRequestException, Logger, } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { DatabaseService } from '../database/database.service.js';
import { MailService } from '../mail/mail.service.js';
import { GoogleIdTokenVerifier } from './google-id-token.js';
import { MIN_SELF_REGISTRATION_AGE, ageOn, birthYearFromRwandanNid, birthdayAtAge, isRealDate, todayIso, } from '../common/utils/age.js';
export function calculateAge(dob) {
    const iso = typeof dob === 'string' ? dob.slice(0, 10) : formatDate(dob);
    return ageOn(iso, todayIso());
}
const PATIENT_SESSION_COLUMNS = 'patient_id, full_name, email, phone_number, is_active, google_sub IS NOT NULL AS google_linked, date_of_birth, gender, household_role';
export function isPatientProfileComplete(p) {
    if (!p.google_linked)
        return true;
    return !!(p.date_of_birth && p.phone_number && p.gender && p.household_role);
}
export function formatDate(date) {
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
let AuthService = AuthService_1 = class AuthService {
    db;
    jwtService;
    mailService;
    googleVerifier;
    logger = new Logger(AuthService_1.name);
    constructor(db, jwtService, mailService, googleVerifier) {
        this.db = db;
        this.jwtService = jwtService;
        this.mailService = mailService;
        this.googleVerifier = googleVerifier;
    }
    async registerPatient(dto) {
        const { fullName, dateOfBirth, phoneNumber, gender, password, householdRole } = dto;
        const cleanEmail = dto.email?.trim().toLowerCase() || null;
        const cleanNationalId = dto.nationalId?.trim() || null;
        const cleanPhone = phoneNumber.trim();
        const calculatedAge = this.validateBirthDetails(dateOfBirth, cleanNationalId);
        if (cleanNationalId) {
            const existingNid = await this.db.query('SELECT patient_id FROM public.patients WHERE national_id = $1 LIMIT 1', [cleanNationalId]);
            if (existingNid.rows.length > 0) {
                throw new ConflictException('A patient with this National ID already exists.');
            }
        }
        if (cleanEmail) {
            const existingEmailPatient = await this.db.query('SELECT patient_id FROM public.patients WHERE LOWER(email) = $1 LIMIT 1', [cleanEmail]);
            const existingEmailPharmacy = await this.db.query('SELECT pharmacy_id FROM public.pharmacies WHERE LOWER(email) = $1 LIMIT 1', [cleanEmail]);
            if (existingEmailPatient.rows.length > 0 || existingEmailPharmacy.rows.length > 0) {
                throw new ConflictException('An account with this email already exists.');
            }
        }
        const existingPhonePatient = await this.db.query('SELECT patient_id FROM public.patients WHERE phone_number = $1 LIMIT 1', [cleanPhone]);
        const existingPhonePharmacy = await this.db.query('SELECT pharmacy_id FROM public.pharmacies WHERE phone_number = $1 LIMIT 1', [cleanPhone]);
        if (existingPhonePatient.rows.length > 0 || existingPhonePharmacy.rows.length > 0) {
            throw new ConflictException('An account with this phone number already exists.');
        }
        const passwordHash = await bcrypt.hash(password, 10);
        try {
            const result = await this.db.query(`INSERT INTO public.patients 
          (national_id, full_name, age, date_of_birth, phone_number, email, gender, password_hash, is_active, household_role)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, $9)
         RETURNING patient_id, national_id, full_name, age, to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth, phone_number, email, gender, household_role`, [cleanNationalId, fullName.trim(), calculatedAge, dateOfBirth, cleanPhone, cleanEmail, gender, passwordHash, householdRole]);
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
        }
        catch (error) {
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
    async registerPharmacy(dto, pharmacyCertificatePath, rdbCertificatePath) {
        const { pharmacyName, phoneNumber, email, tin, password, locationAddress, latitude, longitude } = dto;
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phoneNumber.trim();
        const cleanTin = tin.trim();
        const cleanAddress = locationAddress ? locationAddress.trim() : null;
        const parsedLat = latitude !== undefined && latitude !== null ? Number(latitude) : null;
        const parsedLng = longitude !== undefined && longitude !== null ? Number(longitude) : null;
        const existingEmailPharmacy = await this.db.query('SELECT pharmacy_id FROM public.pharmacies WHERE LOWER(email) = $1 LIMIT 1', [cleanEmail]);
        const existingEmailPatient = await this.db.query('SELECT patient_id FROM public.patients WHERE LOWER(email) = $1 LIMIT 1', [cleanEmail]);
        if (existingEmailPharmacy.rows.length > 0 || existingEmailPatient.rows.length > 0) {
            throw new ConflictException('An account with this email already exists.');
        }
        const existingPhonePharmacy = await this.db.query('SELECT pharmacy_id FROM public.pharmacies WHERE phone_number = $1 LIMIT 1', [cleanPhone]);
        const existingPhonePatient = await this.db.query('SELECT patient_id FROM public.patients WHERE phone_number = $1 LIMIT 1', [cleanPhone]);
        if (existingPhonePharmacy.rows.length > 0 || existingPhonePatient.rows.length > 0) {
            throw new ConflictException('An account with this phone number already exists.');
        }
        const existingTin = await this.db.query('SELECT pharmacy_id FROM public.pharmacies WHERE tin = $1 LIMIT 1', [cleanTin]);
        if (existingTin.rows.length > 0) {
            throw new ConflictException('A pharmacy with this TIN already exists.');
        }
        const passwordHash = await bcrypt.hash(password, 10);
        try {
            const pharmacy = await this.db.transaction(async (client) => {
                const pharmResult = await client.query(`INSERT INTO public.pharmacies 
            (pharmacy_name, phone_number, email, tin, location_address, latitude, longitude, pharmacy_certificate_path, rdb_certificate_path, verification_status, password_hash, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'PENDING', $10, true)
           RETURNING pharmacy_id, pharmacy_name, phone_number, email, tin, location_address, latitude, longitude, verification_status`, [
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
                ]);
                const newPharmacy = pharmResult.rows[0];
                await client.query(`INSERT INTO public.pharmacy_users 
            (pharmacy_id, full_name, email, phone_number, password_hash, role, is_active)
           VALUES ($1, $2, $3, $4, $5, 'PHARMACY_ADMIN', true)`, [newPharmacy.pharmacy_id, pharmacyName.trim(), cleanEmail, cleanPhone, passwordHash]);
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
        }
        catch (error) {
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
    async login(dto) {
        const identifier = dto.identifier.trim();
        const cleanEmail = identifier.toLowerCase();
        const lookupParams = [cleanEmail, identifier];
        const [patientResult, pharmacyUserResult, pharmacyResult, adminResult] = await Promise.all([
            this.db.query(`SELECT patient_id, full_name, email, phone_number, password_hash, is_active,
                google_sub IS NOT NULL AS google_linked, date_of_birth, gender, household_role
         FROM public.patients
         WHERE LOWER(email) = $1 OR phone_number = $2
         ORDER BY (password_hash IS NULL), patient_id
         LIMIT 1`, lookupParams),
            this.db.query(`SELECT pu.pharmacy_user_id, pu.pharmacy_id, pu.full_name, pu.email, pu.phone_number, pu.password_hash, pu.role, pu.is_active,
                p.pharmacy_name, p.is_active AS pharmacy_is_active, p.verification_status
         FROM public.pharmacy_users pu
         JOIN public.pharmacies p ON p.pharmacy_id = pu.pharmacy_id
         WHERE (pu.email IS NOT NULL AND LOWER(pu.email) = $1) OR (pu.phone_number IS NOT NULL AND pu.phone_number = $2)
         LIMIT 1`, lookupParams),
            this.db.query(`SELECT pharmacy_id, pharmacy_name, email, phone_number, password_hash, is_active, verification_status
         FROM public.pharmacies
         WHERE LOWER(email) = $1 OR phone_number = $2
         LIMIT 1`, lookupParams),
            this.db.query(`SELECT admin_id, full_name, email, phone_number, password_hash, is_active, must_change_password
         FROM public.admins
         WHERE LOWER(email) = $1 OR phone_number = $2
         LIMIT 1`, lookupParams),
        ]);
        if (patientResult.rows.length > 0) {
            const patient = patientResult.rows[0];
            if (patient.password_hash) {
                const isMatch = await bcrypt.compare(dto.password, patient.password_hash);
                if (isMatch) {
                    return this.patientSession(patient);
                }
            }
        }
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
                    this.db
                        .query('UPDATE public.pharmacy_users SET last_login_at = CURRENT_TIMESTAMP WHERE pharmacy_user_id = $1', [
                        pUser.pharmacy_user_id,
                    ])
                        .catch((err) => this.logger.warn(`Could not record last login: ${err.message}`));
                    const rawRole = pUser.role === 'OWNER' ? 'PHARMACY_ADMIN' : pUser.role;
                    const role = (rawRole || 'PHARMACY_ADMIN');
                    const token = this.jwtService.sign({
                        sub: Number(pUser.pharmacy_user_id),
                        pharmacyId: Number(pUser.pharmacy_id),
                        pharmacyUserId: Number(pUser.pharmacy_user_id),
                        email: pUser.email || '',
                        phoneNumber: pUser.phone_number,
                        role,
                    });
                    let redirectTo = '/pharmacy/dashboard';
                    if (role === 'PHARMACIST' || role === 'SALES_OFFICER')
                        redirectTo = '/staff/dashboard';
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
        throw new UnauthorizedException('Invalid credentials.');
    }
    patientSession(patient, message = 'Login successful.') {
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
    googleLinkSecret() {
        return `${process.env.JWT_SECRET || 'pharmatrack-dev-secret'}:google-link`;
    }
    async googleSignIn(idToken) {
        const google = await this.googleVerifier.verify(idToken);
        const linked = await this.db.query(`SELECT ${PATIENT_SESSION_COLUMNS} FROM public.patients WHERE google_sub = $1 LIMIT 1`, [google.sub]);
        if (linked.rows.length > 0)
            return this.patientSession(linked.rows[0]);
        const [patientByEmail, staffByEmail] = await Promise.all([
            this.db.query(`SELECT ${PATIENT_SESSION_COLUMNS}, google_sub, password_hash IS NOT NULL AS has_password
         FROM public.patients WHERE LOWER(email) = $1 LIMIT 1`, [google.email]),
            this.db.query(`SELECT 1 FROM public.pharmacies WHERE LOWER(email) = $1
         UNION ALL SELECT 1 FROM public.pharmacy_users WHERE email IS NOT NULL AND LOWER(email) = $1
         UNION ALL SELECT 1 FROM public.admins WHERE LOWER(email) = $1
         LIMIT 1`, [google.email]),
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
            const linkToken = this.jwtService.sign({ purpose: 'google-link', patientId: Number(existing.patient_id), googleSub: google.sub, email: google.email }, { secret: this.googleLinkSecret(), expiresIn: '10m' });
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
            const created = await this.db.query(`INSERT INTO public.patients (full_name, email, google_sub, is_active)
         VALUES ($1, $2, $3, true)
         RETURNING ${PATIENT_SESSION_COLUMNS}`, [google.name || google.email.split('@')[0], google.email, google.sub]);
            return this.patientSession(created.rows[0], 'Account created.');
        }
        catch (error) {
            if (error.code === '23505') {
                const again = await this.db.query(`SELECT ${PATIENT_SESSION_COLUMNS} FROM public.patients WHERE google_sub = $1 LIMIT 1`, [google.sub]);
                if (again.rows.length > 0)
                    return this.patientSession(again.rows[0]);
                throw new ConflictException('An account with this email already exists.');
            }
            throw error;
        }
    }
    async googleLink(linkToken, password) {
        let claims;
        try {
            claims = await this.jwtService.verifyAsync(linkToken, { secret: this.googleLinkSecret() });
        }
        catch {
            throw new UnauthorizedException('This Google sign-in has expired. Please sign in with Google again.');
        }
        if (claims.purpose !== 'google-link' || !claims.patientId || !claims.googleSub || !claims.email) {
            throw new UnauthorizedException('This Google sign-in has expired. Please sign in with Google again.');
        }
        const res = await this.db.query(`SELECT ${PATIENT_SESSION_COLUMNS}, google_sub, password_hash
       FROM public.patients WHERE patient_id = $1`, [claims.patientId]);
        const patient = res.rows[0];
        if (!patient?.password_hash || !(await bcrypt.compare(password || '', patient.password_hash))) {
            throw new UnauthorizedException('Incorrect password.');
        }
        if (String(patient.email || '').toLowerCase() !== claims.email
            || (patient.google_sub && patient.google_sub !== claims.googleSub)) {
            throw new ConflictException('This account changed in the meantime. Please sign in with Google again.');
        }
        try {
            await this.db.query(`UPDATE public.patients SET google_sub = $2, updated_at = CURRENT_TIMESTAMP
         WHERE patient_id = $1 AND (google_sub IS NULL OR google_sub = $2)`, [claims.patientId, claims.googleSub]);
        }
        catch (error) {
            if (error.code === '23505') {
                throw new ConflictException('This Google account is already connected to another PharmaTrack account.');
            }
            throw error;
        }
        return this.patientSession({ ...patient, google_linked: true }, 'Google is now connected to your account.');
    }
    async completePatientProfile(patientId, dto) {
        const cleanNationalId = dto.nationalId?.trim() || null;
        const cleanPhone = dto.phoneNumber.trim();
        const calculatedAge = this.validateBirthDetails(dto.dateOfBirth, cleanNationalId);
        const current = await this.db.query('SELECT date_of_birth, national_id FROM public.patients WHERE patient_id = $1', [patientId]);
        if (current.rows.length === 0)
            throw new UnauthorizedException('User account no longer exists.');
        if (current.rows[0].date_of_birth) {
            throw new BadRequestException('Your profile is already complete. To correct your date of birth, contact PharmaTrack support.');
        }
        const nationalId = current.rows[0].national_id ? null : cleanNationalId;
        const [phoneTaken, nidTaken] = await Promise.all([
            this.db.query(`SELECT 1 FROM public.patients WHERE phone_number = $1 AND patient_id <> $2
         UNION ALL SELECT 1 FROM public.pharmacies WHERE phone_number = $1
         LIMIT 1`, [cleanPhone, patientId]),
            nationalId
                ? this.db.query('SELECT 1 FROM public.patients WHERE national_id = $1 AND patient_id <> $2 LIMIT 1', [nationalId, patientId])
                : Promise.resolve({ rows: [] }),
        ]);
        if (phoneTaken.rows.length > 0)
            throw new ConflictException('An account with this phone number already exists.');
        if (nidTaken.rows.length > 0)
            throw new ConflictException('A patient with this National ID already exists.');
        try {
            await this.db.query(`UPDATE public.patients
         SET date_of_birth = $2, age = $3, phone_number = $4, gender = $5, household_role = $6,
             national_id = COALESCE(national_id, $7), updated_at = CURRENT_TIMESTAMP
         WHERE patient_id = $1 AND date_of_birth IS NULL`, [patientId, dto.dateOfBirth, calculatedAge, cleanPhone, dto.gender, dto.householdRole, nationalId]);
        }
        catch (error) {
            if (error.code === '23505') {
                if (error.constraint?.includes('national_id'))
                    throw new ConflictException('A patient with this National ID already exists.');
                throw new ConflictException('An account with this phone number already exists.');
            }
            throw error;
        }
        const profile = await this.getProfile(patientId, 'PATIENT');
        return { ...profile, message: 'Your profile is complete.' };
    }
    validateBirthDetails(dateOfBirth, cleanNationalId) {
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
    async forgotPassword(dto) {
        const cleanEmail = dto.email.trim().toLowerCase();
        const patientResult = await this.db.query('SELECT patient_id, full_name, email FROM public.patients WHERE LOWER(email) = $1 LIMIT 1', [cleanEmail]);
        const pharmacyResult = await this.db.query('SELECT pharmacy_id, pharmacy_name, email FROM public.pharmacies WHERE LOWER(email) = $1 LIMIT 1', [cleanEmail]);
        let userType = null;
        let userId = null;
        let recipientName = '';
        if (patientResult.rows.length > 0) {
            userType = 'PATIENT';
            userId = Number(patientResult.rows[0].patient_id);
            recipientName = patientResult.rows[0].full_name;
        }
        else if (pharmacyResult.rows.length > 0) {
            userType = 'PHARMACY';
            userId = Number(pharmacyResult.rows[0].pharmacy_id);
            recipientName = pharmacyResult.rows[0].pharmacy_name;
        }
        else {
            const adminResult = await this.db.query('SELECT admin_id, full_name, email FROM public.admins WHERE LOWER(email) = $1 LIMIT 1', [cleanEmail]);
            if (adminResult.rows.length > 0) {
                userType = 'ADMIN';
                userId = Number(adminResult.rows[0].admin_id);
                recipientName = adminResult.rows[0].full_name;
            }
        }
        if (userType && userId) {
            const rawToken = crypto.randomBytes(32).toString('hex');
            const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
            const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
            await this.db.query('UPDATE public.password_resets SET used = true WHERE LOWER(email) = $1 AND used = false', [cleanEmail]);
            await this.db.query(`INSERT INTO public.password_resets 
          (email, user_type, user_id, token_hash, expires_at, used)
         VALUES ($1, $2, $3, $4, $5, false)`, [cleanEmail, userType, userId, tokenHash, expiresAt]);
            this.mailService
                .sendPasswordResetEmail(cleanEmail, recipientName, rawToken)
                .catch((err) => {
                this.logger.error(`Error sending password reset email to ${cleanEmail}: ${err.message}`);
            });
        }
        return {
            success: true,
            message: 'If an account with that email exists, a password reset link has been sent.',
        };
    }
    async resetPassword(dto) {
        const rawToken = dto.token.trim();
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        const result = await this.db.query(`SELECT reset_id, email, user_type, user_id, expires_at 
       FROM public.password_resets 
       WHERE token_hash = $1 AND used = false AND expires_at > NOW() 
       LIMIT 1`, [tokenHash]);
        if (result.rows.length === 0) {
            throw new BadRequestException({
                success: false,
                message: 'Invalid or expired password reset token.',
            });
        }
        const resetRecord = result.rows[0];
        const newPasswordHash = await bcrypt.hash(dto.newPassword, 10);
        if (resetRecord.user_type === 'PATIENT') {
            await this.db.query('UPDATE public.patients SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE patient_id = $2', [newPasswordHash, resetRecord.user_id]);
        }
        else if (resetRecord.user_type === 'PHARMACY') {
            await this.db.transaction(async (client) => {
                await client.query('UPDATE public.pharmacies SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE pharmacy_id = $2', [newPasswordHash, resetRecord.user_id]);
                await client.query('UPDATE public.pharmacy_users SET password_hash = $1 WHERE pharmacy_id = $2', [newPasswordHash, resetRecord.user_id]);
            });
        }
        else if (resetRecord.user_type === 'ADMIN') {
            await this.db.query('UPDATE public.admins SET password_hash = $1, must_change_password = false, updated_at = CURRENT_TIMESTAMP WHERE admin_id = $2', [newPasswordHash, resetRecord.user_id]);
        }
        await this.db.query('UPDATE public.password_resets SET used = true WHERE reset_id = $1', [resetRecord.reset_id]);
        return {
            success: true,
            message: 'Password has been reset successfully.',
        };
    }
    async getMyDocumentPath(pharmacyId, type) {
        const column = type === 'pharmacy' ? 'pharmacy_certificate_path' : 'rdb_certificate_path';
        const result = await this.db.query(`SELECT ${column} FROM public.pharmacies WHERE pharmacy_id = $1`, [pharmacyId]);
        if (result.rows.length === 0) {
            throw new UnauthorizedException('Pharmacy not found.');
        }
        return result.rows[0][column] || null;
    }
    async getProfile(userId, role) {
        if (role === 'PATIENT') {
            const result = await this.db.query(`SELECT patient_id, national_id, full_name, age, to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth, phone_number, email, gender, is_active, created_at,
                household_role, google_sub IS NOT NULL AS google_linked, password_hash IS NOT NULL AS has_password
         FROM public.patients
         WHERE patient_id = $1`, [userId]);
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
        }
        else if (role === 'ADMIN') {
            const result = await this.db.query(`SELECT admin_id, full_name, phone_number, email, is_active, must_change_password, role, created_at 
         FROM public.admins 
         WHERE admin_id = $1`, [userId]);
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
        }
        else if (role === 'PHARMACY_ADMIN' || role === 'PHARMACIST' || role === 'SALES_OFFICER') {
            const result = await this.db.query(`SELECT pu.pharmacy_user_id, pu.pharmacy_id, pu.full_name, pu.email, pu.phone_number, pu.role, pu.is_active,
                p.pharmacy_name, p.location_address, p.latitude, p.longitude, p.tin, p.verification_status, p.is_active AS pharmacy_is_active
         FROM public.pharmacy_users pu
         JOIN public.pharmacies p ON p.pharmacy_id = pu.pharmacy_id
         WHERE pu.pharmacy_user_id = $1`, [userId]);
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
        }
        else {
            const result = await this.db.query(`SELECT 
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
         WHERE pharmacy_id = $1`, [userId]);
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
};
AuthService = AuthService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [DatabaseService,
        JwtService,
        MailService,
        GoogleIdTokenVerifier])
], AuthService);
export { AuthService };
//# sourceMappingURL=auth.service.js.map