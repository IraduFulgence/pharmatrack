import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import bcrypt from 'bcryptjs';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface.js';

/**
 * Where each role's account lives. Every role must be listed: an unknown role is refused,
 * never sent to another table (a patient's ID must not match a pharmacy user's account).
 */
const ACCOUNTS: Record<string, { table: string; id: string; extra: string }> = {
  PATIENT: {
    table: 'public.patients',
    id: 'patient_id',
    extra: `, national_id, gender, household_role, to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth`,
  },
  ADMIN: { table: 'public.admins', id: 'admin_id', extra: '' },
  SYSTEM_ADMIN: { table: 'public.admins', id: 'admin_id', extra: '' },
  PHARMACY: { table: 'public.pharmacy_users', id: 'pharmacy_user_id', extra: ', role' },
  PHARMACY_ADMIN: { table: 'public.pharmacy_users', id: 'pharmacy_user_id', extra: ', role' },
  PHARMACIST: { table: 'public.pharmacy_users', id: 'pharmacy_user_id', extra: ', role' },
  SALES_OFFICER: { table: 'public.pharmacy_users', id: 'pharmacy_user_id', extra: ', role' },
};

@Injectable()
export class ProfileService {
  constructor(private readonly db: DatabaseService) {}

  private account(user: JwtPayload) {
    const account = ACCOUNTS[String(user.role)];
    if (!account) throw new ForbiddenException('This account type has no profile here.');
    return account;
  }

  /** Columns that are safe to send back (never the password hash). */
  private columns(account: { id: string; extra: string }) {
    return `${account.id} AS id, full_name, email, phone_number${account.extra}`;
  }

  async getOwnProfile(user: JwtPayload) {
    const account = this.account(user);
    const res = await this.db.query(
      `SELECT ${this.columns(account)} FROM ${account.table} WHERE ${account.id} = $1`,
      [user.sub],
    );
    if (res.rows.length === 0) throw new NotFoundException('Profile not found.');
    return res.rows[0];
  }

  async updateOwnProfile(user: JwtPayload, dto: UpdateProfileDto) {
    const account = this.account(user);

    // A family manager acting for a member can order for them, but not change their account.
    if (user.actedBy) {
      throw new ForbiddenException('Switch back to your own account to change profile details.');
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    const set = (column: string, value: unknown) => {
      values.push(value);
      fields.push(`${column} = $${values.length}`);
    };

    if (dto.fullName !== undefined) set('full_name', dto.fullName.trim());
    if (dto.email !== undefined) set('email', dto.email.trim().toLowerCase() || null);
    if (dto.phoneNumber !== undefined) set('phone_number', dto.phoneNumber.trim());

    if (dto.password !== undefined) {
      if (!dto.currentPassword) {
        throw new BadRequestException('Enter your current password to set a new one.');
      }
      const current = await this.db.query(
        `SELECT password_hash FROM ${account.table} WHERE ${account.id} = $1`,
        [user.sub],
      );
      const hash = current.rows[0]?.password_hash;
      if (!hash || !(await bcrypt.compare(dto.currentPassword, hash))) {
        throw new UnauthorizedException('Your current password is not correct.');
      }
      set('password_hash', await bcrypt.hash(dto.password, 10));
    }

    if (fields.length === 0) throw new BadRequestException('No fields to update.');

    values.push(user.sub);
    try {
      const result = await this.db.query(
        `UPDATE ${account.table}
         SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
         WHERE ${account.id} = $${values.length}
         RETURNING ${this.columns(account)}`,
        values,
      );
      if (result.rows.length === 0) throw new NotFoundException('Profile not found.');
      return result.rows[0];
    } catch (err: any) {
      if (err?.code === '23505') {
        throw new ConflictException('That email or phone number is already used by another account.');
      }
      throw err;
    }
  }
}
