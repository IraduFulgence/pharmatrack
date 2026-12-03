var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var StaffService_1;
import { Injectable, NotFoundException, BadRequestException, ConflictException, ForbiddenException, Logger, } from '@nestjs/common';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { DatabaseService } from '../database/database.service.js';
import { MailService } from '../mail/mail.service.js';
import { ActivityLogService } from './activity-log.service.js';
let StaffService = StaffService_1 = class StaffService {
    db;
    mailService;
    activityLogger;
    logger = new Logger(StaffService_1.name);
    constructor(db, mailService, activityLogger) {
        this.db = db;
        this.mailService = mailService;
        this.activityLogger = activityLogger;
    }
    async resolvePharmacyId(user, requestedPharmacyId) {
        if (user.role === 'PHARMACY' ||
            user.role === 'PHARMACY_ADMIN' ||
            user.role === 'PHARMACIST' ||
            user.role === 'SALES_OFFICER') {
            return Number(user.pharmacyId || user.sub);
        }
        if (user.role === 'ADMIN' || user.role === 'SYSTEM_ADMIN') {
            if (requestedPharmacyId) {
                return Number(requestedPharmacyId);
            }
            const res = await this.db.query('SELECT pharmacy_id FROM public.pharmacies ORDER BY pharmacy_id ASC LIMIT 1');
            if (res.rows.length === 0) {
                throw new NotFoundException('No pharmacies exist in the system.');
            }
            return Number(res.rows[0].pharmacy_id);
        }
        throw new ForbiddenException('Access denied.');
    }
    async registerStaff(pharmacyId, dto, creatorUserId) {
        const { fullName, phoneNumber, email, role } = dto;
        const cleanPhone = phoneNumber.trim();
        const cleanEmail = email?.trim().toLowerCase() || null;
        const phoneCheck = await this.db.query('SELECT pharmacy_user_id FROM public.pharmacy_users WHERE pharmacy_id = $1 AND phone_number = $2 LIMIT 1', [pharmacyId, cleanPhone]);
        if (phoneCheck.rows.length > 0) {
            throw new ConflictException('A staff member with this telephone number already exists in your pharmacy.');
        }
        if (cleanEmail) {
            const emailCheck = await this.db.query('SELECT pharmacy_user_id FROM public.pharmacy_users WHERE pharmacy_id = $1 AND LOWER(email) = $2 LIMIT 1', [pharmacyId, cleanEmail]);
            if (emailCheck.rows.length > 0) {
                throw new ConflictException('A staff member with this email already exists in your pharmacy.');
            }
        }
        const pharmRes = await this.db.query('SELECT pharmacy_name FROM public.pharmacies WHERE pharmacy_id = $1', [pharmacyId]);
        if (pharmRes.rows.length === 0) {
            throw new NotFoundException('Pharmacy not found.');
        }
        const pharmacyName = pharmRes.rows[0]?.pharmacy_name || 'Your Pharmacy';
        let validCreatorId = null;
        if (creatorUserId) {
            let creatorRows = [];
            try {
                const creatorCheckResult = await this.db.query('SELECT pharmacy_user_id FROM public.pharmacy_users WHERE pharmacy_user_id = $1 LIMIT 1', [creatorUserId]);
                creatorRows = creatorCheckResult?.rows ?? [];
            }
            catch (err) {
                creatorRows = [];
            }
            if (creatorRows.length > 0) {
                validCreatorId = Number(creatorRows[0].pharmacy_user_id);
            }
        }
        const activationCode = Math.floor(100000 + Math.random() * 900000).toString();
        const activationToken = crypto.randomBytes(24).toString('hex');
        const tokenHash = await bcrypt.hash(activationCode, 10);
        const result = await this.db.transaction(async (client) => {
            const userRes = await client.query(`INSERT INTO public.pharmacy_users 
          (pharmacy_id, full_name, phone_number, email, role, is_active, created_by, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, false, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING pharmacy_user_id, pharmacy_id, full_name, phone_number, email, role, is_active, created_at`, [pharmacyId, fullName.trim(), cleanPhone, cleanEmail, role, validCreatorId]);
            const newStaff = userRes.rows[0];
            const newStaffId = Number(newStaff.pharmacy_user_id);
            await client.query(`INSERT INTO public.password_resets 
          (email, user_type, user_id, token_hash, purpose, code, expires_at, used, created_at)
         VALUES ($1, 'PHARMACY', $2, $3, 'ACCOUNT_ACTIVATION', $4, CURRENT_TIMESTAMP + INTERVAL '48 hours', false, CURRENT_TIMESTAMP)`, [cleanEmail || cleanPhone, newStaffId, tokenHash, activationCode]);
            await client.query(`INSERT INTO public.notifications (pharmacy_id, pharmacy_user_id, notification_type, title, message)
         VALUES ($1, $2, 'GENERAL', $3, $4)`, [
                pharmacyId,
                validCreatorId,
                `New Staff Member Registered: ${fullName.trim()}`,
                `${fullName.trim()} was registered as ${role}. Temporary activation code generated: ${activationCode}.`,
            ]);
            return newStaff;
        });
        await this.activityLogger.log(pharmacyId, validCreatorId, 'STAFF_REGISTERED', 'STAFF', Number(result.pharmacy_user_id), { fullName: result.full_name, role: result.role, phoneNumber: result.phone_number });
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        const activationLink = `${frontendUrl}/activate-account?code=${activationCode}&token=${activationToken}&identifier=${encodeURIComponent(cleanEmail || cleanPhone)}`;
        if (cleanEmail) {
            await this.mailService.sendStaffInvitationEmail(cleanEmail, fullName.trim(), pharmacyName, role, activationCode, activationToken);
        }
        return {
            success: true,
            message: cleanEmail
                ? 'Staff registered successfully. Invitation email sent with activation link and code.'
                : 'Staff registered successfully. Use the generated activation credentials for account setup.',
            data: {
                staff: {
                    id: Number(result.pharmacy_user_id),
                    pharmacyId: Number(result.pharmacy_id),
                    fullName: result.full_name,
                    phoneNumber: result.phone_number,
                    email: result.email,
                    role: result.role,
                    isActive: result.is_active,
                    createdAt: result.created_at,
                },
                activation: {
                    activationCode,
                    activationLink,
                    expiresIn: '48 hours',
                },
            },
        };
    }
    async activateAccount(dto) {
        const { identifier, activationCode, password, confirmPassword } = dto;
        if (password !== confirmPassword) {
            throw new BadRequestException('Passwords do not match.');
        }
        const cleanIdentifier = identifier.trim().toLowerCase();
        const userRes = await this.db.query(`SELECT pharmacy_user_id, pharmacy_id, full_name, email, phone_number, is_active, role
       FROM public.pharmacy_users
       WHERE LOWER(email) = $1 OR phone_number = $2
       LIMIT 1`, [cleanIdentifier, identifier.trim()]);
        if (userRes.rows.length === 0) {
            throw new NotFoundException('No staff account found matching the provided identifier.');
        }
        const staff = userRes.rows[0];
        const staffId = Number(staff.pharmacy_user_id);
        const pharmacyId = Number(staff.pharmacy_id);
        const resetRes = await this.db.query(`SELECT reset_id, token_hash, code, expires_at, used
       FROM public.password_resets
       WHERE user_id = $1 
         AND user_type = 'PHARMACY' 
         AND purpose = 'ACCOUNT_ACTIVATION'
         AND used = false
       ORDER BY reset_id DESC
       LIMIT 1`, [staffId]);
        if (resetRes.rows.length === 0) {
            throw new BadRequestException('No pending activation code found for this account or it has already been used.');
        }
        const resetRecord = resetRes.rows[0];
        if (new Date(resetRecord.expires_at) < new Date()) {
            throw new BadRequestException('The activation code has expired. Please request a new one from your Pharmacy Administrator.');
        }
        const isCodeValid = resetRecord.code === activationCode.trim() ||
            (await bcrypt.compare(activationCode.trim(), resetRecord.token_hash));
        if (!isCodeValid) {
            throw new BadRequestException('Invalid activation code.');
        }
        const passwordHash = await bcrypt.hash(password, 10);
        await this.db.transaction(async (client) => {
            await client.query(`UPDATE public.pharmacy_users 
         SET password_hash = $1, is_active = true, updated_at = CURRENT_TIMESTAMP
         WHERE pharmacy_user_id = $2`, [passwordHash, staffId]);
            await client.query('UPDATE public.password_resets SET used = true WHERE reset_id = $1', [resetRecord.reset_id]);
            await client.query(`INSERT INTO public.notifications (pharmacy_id, pharmacy_user_id, notification_type, title, message)
         VALUES ($1, $2, 'GENERAL', $3, $4)`, [
                pharmacyId,
                staffId,
                'Account Successfully Activated',
                `Welcome ${staff.full_name}! Your staff account as ${staff.role} has been activated.`,
            ]);
        });
        await this.activityLogger.log(pharmacyId, staffId, 'STAFF_ACTIVATED', 'STAFF', staffId, { fullName: staff.full_name, role: staff.role });
        return {
            success: true,
            message: 'Account successfully activated! You can now log in with your credentials.',
            data: {
                staffId,
                fullName: staff.full_name,
                role: staff.role,
            },
        };
    }
    async listStaff(pharmacyId, query) {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
        const offset = (page - 1) * limit;
        const conditions = ['pu.pharmacy_id = $1'];
        const params = [pharmacyId];
        let idx = 2;
        if (query.search?.trim()) {
            const term = `%${query.search.trim()}%`;
            conditions.push(`(pu.full_name ILIKE $${idx} OR pu.email ILIKE $${idx} OR pu.phone_number ILIKE $${idx})`);
            params.push(term);
            idx++;
        }
        if (query.role?.trim() && query.role !== 'ALL') {
            conditions.push(`pu.role = $${idx++}`);
            params.push(query.role.trim());
        }
        if (query.status === 'ACTIVE') {
            conditions.push('pu.is_active = true');
        }
        else if (query.status === 'INACTIVE') {
            conditions.push('pu.is_active = false');
        }
        const where = `WHERE ${conditions.join(' AND ')}`;
        const countRes = await this.db.query(`SELECT COUNT(*) FROM public.pharmacy_users pu ${where}`, params);
        const total = Number(countRes.rows[0].count);
        const listRes = await this.db.query(`SELECT 
        pu.pharmacy_user_id AS id,
        pu.pharmacy_id,
        pu.full_name,
        pu.email,
        pu.phone_number,
        pu.role,
        pu.is_active,
        to_char(pu.created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at,
        to_char(pu.updated_at, 'YYYY-MM-DD HH24:MI:SS') AS updated_at,
        to_char(pu.last_login_at, 'YYYY-MM-DD HH24:MI:SS') AS last_login_at,
        creator.full_name AS created_by_name
       FROM public.pharmacy_users pu
       LEFT JOIN public.pharmacy_users creator ON creator.pharmacy_user_id = pu.created_by
       ${where}
       ORDER BY pu.pharmacy_user_id DESC
       LIMIT $${idx} OFFSET $${idx + 1}`, [...params, limit, offset]);
        return {
            success: true,
            message: 'Staff list retrieved successfully.',
            data: {
                staff: listRes.rows.map((s) => ({
                    ...s,
                    status: s.is_active ? 'ACTIVE' : 'INACTIVE',
                })),
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit),
                },
            },
        };
    }
    async getStaffById(pharmacyId, staffId) {
        const res = await this.db.query(`SELECT 
        pu.pharmacy_user_id AS id,
        pu.pharmacy_id,
        pu.full_name,
        pu.email,
        pu.phone_number,
        pu.role,
        pu.is_active,
        to_char(pu.created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at,
        to_char(pu.updated_at, 'YYYY-MM-DD HH24:MI:SS') AS updated_at,
        to_char(pu.last_login_at, 'YYYY-MM-DD HH24:MI:SS') AS last_login_at,
        creator.full_name AS created_by_name,
        (SELECT COUNT(*) FROM public.pharmacy_user_activity_logs al WHERE al.pharmacy_user_id = pu.pharmacy_user_id) AS total_activities,
        (SELECT COUNT(*) FROM public.sales s WHERE s.pharmacy_user_id = pu.pharmacy_user_id) AS total_sales_count,
        (SELECT COALESCE(SUM(s.net_total_amount), 0) FROM public.sales s WHERE s.pharmacy_user_id = pu.pharmacy_user_id) AS total_sales_revenue
       FROM public.pharmacy_users pu
       LEFT JOIN public.pharmacy_users creator ON creator.pharmacy_user_id = pu.created_by
       WHERE pu.pharmacy_user_id = $1 AND pu.pharmacy_id = $2`, [staffId, pharmacyId]);
        if (res.rows.length === 0) {
            throw new NotFoundException(`Staff member with ID ${staffId} not found in this pharmacy.`);
        }
        return {
            success: true,
            message: 'Staff details retrieved successfully.',
            data: res.rows[0],
        };
    }
    async updateStaff(pharmacyId, staffId, dto, actorUserId) {
        const existingRes = await this.db.query('SELECT pharmacy_user_id, full_name, email, phone_number, role, is_active FROM public.pharmacy_users WHERE pharmacy_user_id = $1 AND pharmacy_id = $2', [staffId, pharmacyId]);
        if (existingRes.rows.length === 0) {
            throw new NotFoundException(`Staff member with ID ${staffId} not found in this pharmacy.`);
        }
        const current = existingRes.rows[0];
        if (dto.phoneNumber && dto.phoneNumber.trim() !== current.phone_number) {
            const phoneCheck = await this.db.query('SELECT pharmacy_user_id FROM public.pharmacy_users WHERE pharmacy_id = $1 AND phone_number = $2 AND pharmacy_user_id != $3', [pharmacyId, dto.phoneNumber.trim(), staffId]);
            if (phoneCheck.rows.length > 0) {
                throw new ConflictException('Telephone number is already in use by another staff member.');
            }
        }
        if (dto.email && dto.email.trim().toLowerCase() !== (current.email || '').toLowerCase()) {
            const emailCheck = await this.db.query('SELECT pharmacy_user_id FROM public.pharmacy_users WHERE pharmacy_id = $1 AND LOWER(email) = $2 AND pharmacy_user_id != $3', [pharmacyId, dto.email.trim().toLowerCase(), staffId]);
            if (emailCheck.rows.length > 0) {
                throw new ConflictException('Email address is already in use by another staff member.');
            }
        }
        const updates = ['updated_at = CURRENT_TIMESTAMP'];
        const params = [staffId, pharmacyId];
        let pIdx = 3;
        if (dto.fullName?.trim()) {
            updates.push(`full_name = $${pIdx++}`);
            params.push(dto.fullName.trim());
        }
        if (dto.phoneNumber?.trim()) {
            updates.push(`phone_number = $${pIdx++}`);
            params.push(dto.phoneNumber.trim());
        }
        if (dto.email !== undefined) {
            updates.push(`email = $${pIdx++}`);
            params.push(dto.email?.trim().toLowerCase() || null);
        }
        if (dto.role) {
            updates.push(`role = $${pIdx++}`);
            params.push(dto.role);
        }
        const updateRes = await this.db.query(`UPDATE public.pharmacy_users 
       SET ${updates.join(', ')} 
       WHERE pharmacy_user_id = $1 AND pharmacy_id = $2
       RETURNING pharmacy_user_id AS id, pharmacy_id, full_name, email, phone_number, role, is_active, updated_at`, params);
        await this.activityLogger.log(pharmacyId, actorUserId || null, 'STAFF_UPDATED', 'STAFF', staffId, { changes: dto });
        return {
            success: true,
            message: 'Staff information updated successfully.',
            data: updateRes.rows[0],
        };
    }
    async toggleStaffStatus(pharmacyId, staffId, actorUserId) {
        if (actorUserId && actorUserId === staffId) {
            throw new BadRequestException('You cannot suspend or deactivate your own account.');
        }
        const staffRes = await this.db.query('SELECT pharmacy_user_id, full_name, role, is_active FROM public.pharmacy_users WHERE pharmacy_user_id = $1 AND pharmacy_id = $2', [staffId, pharmacyId]);
        if (staffRes.rows.length === 0) {
            throw new NotFoundException(`Staff member with ID ${staffId} not found in this pharmacy.`);
        }
        const staff = staffRes.rows[0];
        const newStatus = !staff.is_active;
        await this.db.query('UPDATE public.pharmacy_users SET is_active = $1, updated_at = CURRENT_TIMESTAMP WHERE pharmacy_user_id = $2 AND pharmacy_id = $3', [newStatus, staffId, pharmacyId]);
        const action = newStatus ? 'STAFF_REACTIVATED' : 'STAFF_SUSPENDED';
        await this.activityLogger.log(pharmacyId, actorUserId || null, action, 'STAFF', staffId, { staffName: staff.full_name, role: staff.role, newStatus });
        return {
            success: true,
            message: newStatus ? 'Staff account reactivated successfully.' : 'Staff account suspended successfully.',
            data: {
                id: staffId,
                fullName: staff.full_name,
                role: staff.role,
                isActive: newStatus,
            },
        };
    }
    async reissueActivationCode(pharmacyId, staffId, actorUserId) {
        const staffRes = await this.db.query('SELECT pharmacy_user_id, full_name, email, phone_number, role, is_active FROM public.pharmacy_users WHERE pharmacy_user_id = $1 AND pharmacy_id = $2', [staffId, pharmacyId]);
        if (staffRes.rows.length === 0) {
            throw new NotFoundException(`Staff member with ID ${staffId} not found in this pharmacy.`);
        }
        const staff = staffRes.rows[0];
        const pharmRes = await this.db.query('SELECT pharmacy_name FROM public.pharmacies WHERE pharmacy_id = $1', [pharmacyId]);
        const pharmacyName = pharmRes.rows[0]?.pharmacy_name || 'Your Pharmacy';
        const activationCode = Math.floor(100000 + Math.random() * 900000).toString();
        const activationToken = crypto.randomBytes(24).toString('hex');
        const tokenHash = await bcrypt.hash(activationCode, 10);
        await this.db.query(`UPDATE public.password_resets SET used = true WHERE user_id = $1 AND user_type = 'PHARMACY' AND purpose = 'ACCOUNT_ACTIVATION'`, [staffId]);
        await this.db.query(`INSERT INTO public.password_resets 
        (email, user_type, user_id, token_hash, purpose, code, expires_at, used, created_at)
       VALUES ($1, 'PHARMACY', $2, $3, 'ACCOUNT_ACTIVATION', $4, CURRENT_TIMESTAMP + INTERVAL '48 hours', false, CURRENT_TIMESTAMP)`, [staff.email || staff.phone_number, staffId, tokenHash, activationCode]);
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        const activationLink = `${frontendUrl}/activate-account?code=${activationCode}&token=${activationToken}&identifier=${encodeURIComponent(staff.email || staff.phone_number)}`;
        if (staff.email) {
            await this.mailService.sendStaffInvitationEmail(staff.email, staff.full_name, pharmacyName, staff.role, activationCode, activationToken);
        }
        await this.activityLogger.log(pharmacyId, actorUserId || null, 'STAFF_CODE_REISSUED', 'STAFF', staffId, { fullName: staff.full_name });
        return {
            success: true,
            message: 'New activation credentials generated successfully.',
            data: {
                staffId,
                activationCode,
                activationLink,
                expiresIn: '48 hours',
            },
        };
    }
    async getStaffSalesReport(pharmacyId, query) {
        const saleConditions = ['s.pharmacy_user_id = pu.pharmacy_user_id', 's.pharmacy_id = $1', "s.sale_status != 'CANCELLED'"];
        const staffConditions = ['pu.pharmacy_id = $1'];
        const params = [pharmacyId];
        let idx = 2;
        if (query.staffId) {
            staffConditions.push(`pu.pharmacy_user_id = $${idx++}`);
            params.push(query.staffId);
        }
        const period = query.period?.trim().toLowerCase();
        if (!query.startDate?.trim() && !query.endDate?.trim() && period && period !== 'custom' && period !== 'all') {
            if (period === 'today')
                saleConditions.push('s.created_at >= CURRENT_DATE');
            else if (period === 'week')
                saleConditions.push("s.created_at >= CURRENT_DATE - INTERVAL '6 days'");
            else if (period === 'month')
                saleConditions.push("s.created_at >= CURRENT_DATE - INTERVAL '29 days'");
        }
        if (query.startDate?.trim()) {
            saleConditions.push(`s.created_at >= $${idx++}`);
            params.push(`${query.startDate.trim()} 00:00:00`);
        }
        if (query.endDate?.trim()) {
            saleConditions.push(`s.created_at <= $${idx++}`);
            params.push(`${query.endDate.trim()} 23:59:59`);
        }
        const res = await this.db.query(`SELECT
        pu.pharmacy_user_id,
        pu.full_name AS staff_name,
        pu.role AS staff_role,
        pu.is_active,
        COUNT(s.sale_id) AS total_sales_count,
        COALESCE(SUM(s.net_total_amount), 0) AS total_revenue,
        COALESCE(SUM(s.patient_contribution), 0) AS patient_revenue,
        COALESCE(SUM(s.insurance_contribution), 0) AS insurance_revenue,
        COUNT(s.sale_id) FILTER (WHERE s.payment_category = 'PRIVATE') AS private_sales_count,
        COUNT(s.sale_id) FILTER (WHERE s.payment_category = 'INSURANCE') AS insurance_sales_count,
        COALESCE(SUM(si.item_quantity), 0) AS total_medicines_sold
       FROM public.pharmacy_users pu
       LEFT JOIN public.sales s ON ${saleConditions.join(' AND ')}
       LEFT JOIN (
         SELECT sale_id, SUM(quantity) AS item_quantity
         FROM public.sale_items
         GROUP BY sale_id
       ) si ON si.sale_id = s.sale_id
       WHERE ${staffConditions.join(' AND ')}
       GROUP BY pu.pharmacy_user_id, pu.full_name, pu.role, pu.is_active
       ORDER BY total_revenue DESC, pu.full_name ASC`, params);
        return {
            success: true,
            message: 'Staff sales report retrieved successfully.',
            data: res.rows.map((r) => ({
                staffId: Number(r.pharmacy_user_id),
                staffName: r.staff_name,
                staffRole: r.staff_role,
                isActive: r.is_active,
                totalSalesCount: Number(r.total_sales_count),
                totalRevenue: Number(Number(r.total_revenue).toFixed(2)),
                patientRevenue: Number(Number(r.patient_revenue).toFixed(2)),
                insuranceRevenue: Number(Number(r.insurance_revenue).toFixed(2)),
                privateSalesCount: Number(r.private_sales_count),
                insuranceSalesCount: Number(r.insurance_sales_count),
                totalMedicinesSold: Number(r.total_medicines_sold),
            })),
        };
    }
    async getStaffInventoryOperationsReport(pharmacyId, query) {
        const conditions = ['it.pharmacy_id = $1'];
        const params = [pharmacyId];
        let idx = 2;
        if (query.staffId) {
            conditions.push(`it.pharmacy_user_id = $${idx++}`);
            params.push(query.staffId);
        }
        if (query.type?.trim()) {
            conditions.push(`it.transaction_type = $${idx++}`);
            params.push(query.type.trim());
        }
        if (query.startDate?.trim()) {
            conditions.push(`it.created_at >= $${idx++}`);
            params.push(`${query.startDate.trim()} 00:00:00`);
        }
        if (query.endDate?.trim()) {
            conditions.push(`it.created_at <= $${idx++}`);
            params.push(`${query.endDate.trim()} 23:59:59`);
        }
        const where = `WHERE ${conditions.join(' AND ')}`;
        const res = await this.db.query(`SELECT 
        it.transaction_type,
        COUNT(it.transaction_id) AS operation_count,
        COALESCE(SUM(it.quantity), 0) AS total_quantity,
        pu.pharmacy_user_id,
        pu.full_name AS staff_name,
        pu.role AS staff_role
       FROM public.inventory_transactions it
       LEFT JOIN public.pharmacy_users pu ON pu.pharmacy_user_id = it.pharmacy_user_id
       ${where}
       GROUP BY it.transaction_type, pu.pharmacy_user_id, pu.full_name, pu.role
       ORDER BY it.transaction_type ASC, operation_count DESC`, params);
        return {
            success: true,
            message: 'Staff inventory operations report retrieved successfully.',
            data: res.rows,
        };
    }
    async getMyPersonalReport(pharmacyId, pharmacyUserId, period = 'today') {
        let dateFilter = '';
        if (period === 'today') {
            dateFilter = 'AND s.created_at >= CURRENT_DATE';
        }
        else if (period === 'week') {
            dateFilter = "AND s.created_at >= CURRENT_DATE - INTERVAL '7 days'";
        }
        else if (period === 'month') {
            dateFilter = "AND s.created_at >= CURRENT_DATE - INTERVAL '30 days'";
        }
        const salesRes = await this.db.query(`SELECT 
        COUNT(s.sale_id) AS total_sales,
        COALESCE(SUM(s.net_total_amount), 0) AS total_revenue,
        COALESCE(SUM(s.patient_contribution), 0) AS patient_contribution,
        COALESCE(SUM(s.insurance_contribution), 0) AS insurance_contribution,
        COUNT(s.sale_id) FILTER (WHERE s.payment_category = 'PRIVATE') AS private_sales,
        COUNT(s.sale_id) FILTER (WHERE s.payment_category = 'INSURANCE') AS insurance_sales
       FROM public.sales s
       WHERE s.pharmacy_id = $1 AND s.pharmacy_user_id = $2 AND s.sale_status != 'CANCELLED' ${dateFilter}`, [pharmacyId, pharmacyUserId]);
        const sRow = salesRes.rows[0];
        const medRes = await this.db.query(`SELECT COALESCE(SUM(si.quantity), 0) AS medicines_sold
       FROM public.sale_items si
       JOIN public.sales s ON s.sale_id = si.sale_id
       WHERE s.pharmacy_id = $1 AND s.pharmacy_user_id = $2 AND s.sale_status != 'CANCELLED' ${dateFilter}`, [pharmacyId, pharmacyUserId]);
        const recentSales = await this.db.query(`SELECT s.sale_id, s.receipt_number, s.customer_name, s.payment_category, s.net_total_amount, s.payment_status,
              to_char(s.created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at
       FROM public.sales s
       WHERE s.pharmacy_id = $1 AND s.pharmacy_user_id = $2
       ORDER BY s.sale_id DESC
       LIMIT 10`, [pharmacyId, pharmacyUserId]);
        return {
            success: true,
            message: 'Personal performance report retrieved successfully.',
            data: {
                period,
                summary: {
                    totalSales: Number(sRow.total_sales || 0),
                    totalRevenue: Number(Number(sRow.total_revenue || 0).toFixed(2)),
                    patientContribution: Number(Number(sRow.patient_contribution || 0).toFixed(2)),
                    insuranceContribution: Number(Number(sRow.insurance_contribution || 0).toFixed(2)),
                    privateSalesCount: Number(sRow.private_sales || 0),
                    insuranceSalesCount: Number(sRow.insurance_sales || 0),
                    totalMedicinesSold: Number(medRes.rows[0]?.medicines_sold || 0),
                },
                recentSales: recentSales.rows,
            },
        };
    }
    async getInventoryMonitor(pharmacyId) {
        const newStockRes = await this.db.query(`SELECT 
        ib.inventory_id,
        ib.batch_number,
        m.medicine_name,
        m.strength,
        m.dosage_form,
        it.quantity AS quantity_received,
        to_char(ib.expiry_date, 'YYYY-MM-DD') AS expiry_date,
        to_char(it.created_at, 'YYYY-MM-DD HH24:MI:SS') AS received_at,
        pu.full_name AS received_by_staff
       FROM public.inventory_transactions it
       JOIN public.inventory_batches ib ON ib.inventory_id = it.inventory_id
       JOIN public.medicines m ON m.medicine_id = ib.medicine_id
       LEFT JOIN public.pharmacy_users pu ON pu.pharmacy_user_id = it.pharmacy_user_id
       WHERE it.pharmacy_id = $1 AND it.transaction_type = 'STOCK_IN'
       ORDER BY it.transaction_id DESC
       LIMIT 15`, [pharmacyId]);
        const stockOutRes = await this.db.query(`SELECT 
        it.transaction_id,
        m.medicine_name,
        m.strength,
        ib.batch_number,
        it.quantity AS quantity_deducted,
        it.new_quantity AS remaining_quantity,
        to_char(it.created_at, 'YYYY-MM-DD HH24:MI:SS') AS transaction_date,
        pu.full_name AS staff_name
       FROM public.inventory_transactions it
       JOIN public.inventory_batches ib ON ib.inventory_id = it.inventory_id
       JOIN public.medicines m ON m.medicine_id = ib.medicine_id
       LEFT JOIN public.pharmacy_users pu ON pu.pharmacy_user_id = it.pharmacy_user_id
       WHERE it.pharmacy_id = $1 AND it.transaction_type = 'STOCK_OUT'
       ORDER BY it.transaction_id DESC
       LIMIT 15`, [pharmacyId]);
        const lowStockRes = await this.db.query(`SELECT 
        ib.inventory_id,
        ib.batch_number,
        m.medicine_name,
        m.strength,
        m.dosage_form,
        ib.quantity AS current_stock,
        ib.reorder_level,
        CASE WHEN ib.quantity = 0 THEN 'OUT_OF_STOCK' ELSE 'LOW_STOCK' END AS stock_status,
        to_char(ib.expiry_date, 'YYYY-MM-DD') AS expiry_date
       FROM public.inventory_batches ib
       JOIN public.medicines m ON m.medicine_id = ib.medicine_id
       WHERE ib.pharmacy_id = $1 AND ib.quantity <= ib.reorder_level
       ORDER BY ib.quantity ASC, ib.inventory_id ASC
       LIMIT 25`, [pharmacyId]);
        const damagedStockRes = await this.db.query(`SELECT 
        it.transaction_id,
        m.medicine_name,
        ib.batch_number,
        it.quantity AS damaged_quantity,
        it.reason AS damage_reason,
        it.notes,
        to_char(it.created_at, 'YYYY-MM-DD HH24:MI:SS') AS reported_at,
        pu.full_name AS reported_by_staff
       FROM public.inventory_transactions it
       JOIN public.inventory_batches ib ON ib.inventory_id = it.inventory_id
       JOIN public.medicines m ON m.medicine_id = ib.medicine_id
       LEFT JOIN public.pharmacy_users pu ON pu.pharmacy_user_id = it.pharmacy_user_id
       WHERE it.pharmacy_id = $1 AND (it.transaction_type IN ('DAMAGED', 'ADJUSTMENT_DAMAGED') OR it.reason ILIKE '%damag%')
       ORDER BY it.transaction_id DESC
       LIMIT 15`, [pharmacyId]);
        return {
            success: true,
            message: 'Inventory monitoring data retrieved successfully.',
            data: {
                newStock: newStockRes.rows,
                stockOut: stockOutRes.rows,
                lowStock: lowStockRes.rows,
                damagedStock: damagedStockRes.rows,
            },
        };
    }
    async updatePharmacyProfile(pharmacyId, dto, actorUserId) {
        const updates = [];
        const params = [pharmacyId];
        let idx = 2;
        if (dto.pharmacyName?.trim()) {
            updates.push(`pharmacy_name = $${idx++}`);
            params.push(dto.pharmacyName.trim());
        }
        if (dto.locationAddress?.trim()) {
            updates.push(`location_address = $${idx++}`);
            params.push(dto.locationAddress.trim());
        }
        if (dto.latitude !== undefined) {
            updates.push(`latitude = $${idx++}`);
            params.push(dto.latitude);
        }
        if (dto.longitude !== undefined) {
            updates.push(`longitude = $${idx++}`);
            params.push(dto.longitude);
        }
        if (dto.phoneNumber?.trim()) {
            updates.push(`phone_number = $${idx++}`);
            params.push(dto.phoneNumber.trim());
        }
        if (dto.email?.trim()) {
            updates.push(`email = $${idx++}`);
            params.push(dto.email.trim().toLowerCase());
        }
        if (updates.length === 0) {
            throw new BadRequestException('No valid fields provided to update.');
        }
        const res = await this.db.query(`UPDATE public.pharmacies 
       SET ${updates.join(', ')} 
       WHERE pharmacy_id = $1 
       RETURNING pharmacy_id, pharmacy_name, location_address, latitude, longitude, phone_number, email, tin, verification_status`, params);
        if (res.rows.length === 0) {
            throw new NotFoundException(`Pharmacy with ID ${pharmacyId} not found.`);
        }
        await this.activityLogger.log(pharmacyId, actorUserId || null, 'PHARMACY_PROFILE_UPDATED', 'PHARMACY', pharmacyId, { changes: dto });
        return {
            success: true,
            message: 'Pharmacy profile updated successfully.',
            data: res.rows[0],
        };
    }
};
StaffService = StaffService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [DatabaseService,
        MailService,
        ActivityLogService])
], StaffService);
export { StaffService };
//# sourceMappingURL=staff.service.js.map