var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import bcrypt from 'bcryptjs';
let ProfileService = class ProfileService {
    db;
    constructor(db) {
        this.db = db;
    }
    async getOwnProfile(user) {
        if (user.role === 'SYSTEM_ADMIN') {
            const res = await this.db.query('SELECT admin_id, full_name, email, phone_number FROM public.admins WHERE admin_id = $1', [user.sub]);
            if (res.rows.length === 0) {
                throw new NotFoundException('Admin not found');
            }
            return res.rows[0];
        }
        const res = await this.db.query('SELECT pharmacy_user_id, full_name, email, phone_number FROM public.pharmacy_users WHERE pharmacy_user_id = $1', [user.sub]);
        if (res.rows.length === 0) {
            throw new NotFoundException('User not found');
        }
        return res.rows[0];
    }
    async updateOwnProfile(user, dto) {
        const fields = [];
        const values = [];
        let idx = 1;
        if (dto.fullName !== undefined) {
            fields.push(`full_name = $${idx++}`);
            values.push(dto.fullName);
        }
        if (dto.email !== undefined) {
            fields.push(`email = $${idx++}`);
            values.push(dto.email);
        }
        if (dto.phoneNumber !== undefined) {
            fields.push(`phone_number = $${idx++}`);
            values.push(dto.phoneNumber);
        }
        if (dto.password !== undefined) {
            const hash = await bcrypt.hash(dto.password, 10);
            fields.push(`password_hash = $${idx++}`);
            values.push(hash);
        }
        if (dto.avatarUrl !== undefined) {
            fields.push(`avatar_url = $${idx++}`);
            values.push(dto.avatarUrl);
        }
        if (fields.length === 0) {
            throw new BadRequestException('No fields to update');
        }
        values.push(user.sub);
        const table = user.role === 'SYSTEM_ADMIN' ? 'public.admins' : 'public.pharmacy_users';
        const idColumn = user.role === 'SYSTEM_ADMIN' ? 'admin_id' : 'pharmacy_user_id';
        const query = `UPDATE ${table} SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE ${idColumn} = $${idx} RETURNING *`;
        const result = await this.db.query(query, values);
        if (result.rows.length === 0) {
            throw new NotFoundException('Profile not found after update');
        }
        return result.rows[0];
    }
};
ProfileService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [DatabaseService])
], ProfileService);
export { ProfileService };
//# sourceMappingURL=profile.service.js.map