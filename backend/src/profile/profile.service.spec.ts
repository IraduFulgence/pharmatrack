import { describe, it, expect, beforeEach, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ProfileService } from './profile.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

describe('ProfileService', () => {
  let db: { query: ReturnType<typeof vi.fn> };
  let service: ProfileService;

  beforeEach(() => {
    db = { query: vi.fn() };
    service = new ProfileService(db as any);
  });

  it("reads a patient's profile from the patients table, never a pharmacy user with the same ID", async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 5, full_name: 'Keza' }] });
    await service.getOwnProfile({ sub: 5, role: 'PATIENT' } as any);
    const sql = db.query.mock.calls[0][0];
    expect(sql).toContain('FROM public.patients');
    expect(sql).not.toContain('pharmacy_users');
    expect(sql).not.toContain('password_hash');
  });

  it('sends admins and pharmacy staff to their own tables', async () => {
    db.query.mockResolvedValue({ rows: [{ id: 1 }] });
    await service.getOwnProfile({ sub: 1, role: 'ADMIN' } as any);
    await service.getOwnProfile({ sub: 1, role: 'PHARMACIST' } as any);
    expect(db.query.mock.calls[0][0]).toContain('FROM public.admins');
    expect(db.query.mock.calls[1][0]).toContain('FROM public.pharmacy_users');
  });

  it('refuses roles it does not know', async () => {
    await expect(service.getOwnProfile({ sub: 1, role: 'SOMETHING' } as any)).rejects.toBeInstanceOf(ForbiddenException);
    expect(db.query).not.toHaveBeenCalled();
  });

  it("updates a patient's own row and never returns the password hash", async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 5, email: 'k@example.com' }] });
    await service.updateOwnProfile({ sub: 5, role: 'PATIENT' } as any, { email: ' K@Example.com ', phoneNumber: '+250788123456' });
    const [sql, values] = db.query.mock.calls[0];
    expect(sql).toContain('UPDATE public.patients');
    expect(sql).toContain('WHERE patient_id = $3');
    expect(sql).not.toMatch(/RETURNING \*/);
    expect(values).toEqual(['k@example.com', '+250788123456', 5]);
  });

  it('needs the current password to set a new one', async () => {
    const patient = { sub: 5, role: 'PATIENT' } as any;
    await expect(service.updateOwnProfile(patient, { password: 'new-password-1' })).rejects.toBeInstanceOf(BadRequestException);

    db.query.mockResolvedValueOnce({ rows: [{ password_hash: await bcrypt.hash('right-password', 4) }] });
    await expect(
      service.updateOwnProfile(patient, { password: 'new-password-1', currentPassword: 'wrong-password' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    db.query
      .mockResolvedValueOnce({ rows: [{ password_hash: await bcrypt.hash('right-password', 4) }] })
      .mockResolvedValueOnce({ rows: [{ id: 5 }] });
    await service.updateOwnProfile(patient, { password: 'new-password-1', currentPassword: 'right-password' });
    expect(db.query.mock.calls.at(-1)?.[0]).toContain('password_hash = $1');
  });

  it('does not let a family manager change a member account while acting for them', async () => {
    await expect(
      service.updateOwnProfile({ sub: 9, role: 'PATIENT', actedBy: 5 } as any, { email: 'x@example.com' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('explains when the email or phone is already used', async () => {
    db.query.mockRejectedValueOnce(Object.assign(new Error('duplicate key'), { code: '23505' }));
    await expect(
      service.updateOwnProfile({ sub: 5, role: 'PATIENT' } as any, { phoneNumber: '+250788000000' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('UpdateProfileDto', () => {
  const check = (body: object) => validate(plainToInstance(UpdateProfileDto, body));

  it('accepts valid changes, including removing the email', async () => {
    expect(await check({ email: 'a@example.com', phoneNumber: '+250788123456' })).toHaveLength(0);
    expect(await check({ email: '' })).toHaveLength(0);
  });

  it('rejects bad phone numbers, emails and short passwords', async () => {
    expect((await check({ phoneNumber: '0788123456' })).length).toBeGreaterThan(0);
    expect((await check({ email: 'not-an-email' })).length).toBeGreaterThan(0);
    expect((await check({ password: 'short' })).length).toBeGreaterThan(0);
  });
});
