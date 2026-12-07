var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var DatabaseService_1;
import path from 'node:path';
import * as dotenvModule from 'dotenv';
const dotenv = dotenvModule.default || dotenvModule;
if (dotenv && typeof dotenv.config === 'function') {
    dotenv.config();
    dotenv.config({ path: path.resolve(process.cwd(), '.env') });
    dotenv.config({ path: path.resolve(process.cwd(), 'backend', '.env') });
}
import { Injectable, Logger, } from '@nestjs/common';
import { createHash } from 'node:crypto';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { seedTestPrescriptions } from './seeds/test-prescriptions.js';
const { Pool } = pg;
const POOL_MAX = Math.max(1, Number(process.env.DB_POOL_MAX) || 8);
let DatabaseService = DatabaseService_1 = class DatabaseService {
    logger = new Logger(DatabaseService_1.name);
    pool;
    constructor() {
        const isSsl = process.env.DB_SSL === 'true' ||
            (process.env.DB_HOST &&
                process.env.DB_HOST !== 'localhost' &&
                process.env.DB_HOST !== '127.0.0.1') ||
            Boolean(process.env.DATABASE_URL);
        const poolConfig = process.env.DATABASE_URL
            ? {
                connectionString: process.env.DATABASE_URL,
                max: POOL_MAX,
                idleTimeoutMillis: 30000,
                connectionTimeoutMillis: Number(process.env.DB_TIMEOUT) || 15000,
                ssl: isSsl ? { rejectUnauthorized: false } : false,
            }
            : {
                host: process.env.DB_HOST || 'localhost',
                port: Number(process.env.DB_PORT) || 5432,
                user: process.env.DB_USERNAME || 'postgres',
                password: process.env.DB_PASSWORD || 'postgres',
                database: process.env.DB_DATABASE || 'pharmatrack_db',
                max: POOL_MAX,
                idleTimeoutMillis: 30000,
                connectionTimeoutMillis: Number(process.env.DB_TIMEOUT) || 15000,
                ssl: isSsl ? { rejectUnauthorized: false } : false,
            };
        this.pool = new Pool(poolConfig);
        this.pool.on('error', (err) => {
            this.logger.error('Unexpected error on idle PostgreSQL client', err);
        });
    }
    async onModuleInit() {
        try {
            const client = await this.pool.connect();
            this.logger.log('Successfully connected to PostgreSQL database.');
            client.release();
            await this.runMigrationsIfChanged();
            if (process.env.SEED_TEST_PRESCRIPTIONS === 'true') {
                try {
                    await seedTestPrescriptions(this.pool, this.logger);
                }
                catch (err) {
                    this.logger.error(`Could not create test prescriptions: ${err.message}`);
                }
            }
        }
        catch (err) {
            this.logger.error(`Database connection error: ${err.message}`);
        }
    }
    async onModuleDestroy() {
        await this.pool.end();
        this.logger.log('PostgreSQL connection pool closed.');
    }
    async query(text, params) {
        return this.pool.query(text, params);
    }
    async getClient() {
        return this.pool.connect();
    }
    async transaction(callback) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            const result = await callback(client);
            await client.query('COMMIT');
            return result;
        }
        catch (error) {
            await client.query('ROLLBACK');
            throw error;
        }
        finally {
            client.release();
        }
    }
    async runMigrationsIfChanged() {
        const fingerprint = createHash('sha256')
            .update(this.runMigrations.toString())
            .update(`${process.env.INITIAL_ADMIN_EMAIL || ''}`)
            .digest('hex');
        try {
            const res = await this.pool.query(`SELECT value FROM public.app_schema_state WHERE key = 'migrations'`);
            if (res.rows[0]?.value === fingerprint) {
                this.logger.log('Database schema is up to date.');
                return;
            }
        }
        catch {
        }
        if (!(await this.runMigrations()))
            return;
        try {
            await this.pool.query(`
        CREATE TABLE IF NOT EXISTS public.app_schema_state (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        )`);
            await this.pool.query(`INSERT INTO public.app_schema_state (key, value) VALUES ('migrations', $1)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP`, [fingerprint]);
        }
        catch (err) {
            this.logger.warn(`Could not record the schema fingerprint (checks will run again next start): ${err.message}`);
        }
    }
    async runMigrations() {
        try {
            await this.pool.query(`
        CREATE TABLE IF NOT EXISTS public.patient_chats (
          chat_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          patient_user_id BIGINT NOT NULL REFERENCES public.patients(patient_id) ON DELETE CASCADE,
          pharmacy_id BIGINT NOT NULL REFERENCES public.pharmacies(pharmacy_id) ON DELETE CASCADE,
          status VARCHAR(20) DEFAULT 'OPEN' NOT NULL CHECK (status IN ('OPEN', 'CLOSED')),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          CONSTRAINT uq_patient_chat UNIQUE (patient_user_id, pharmacy_id)
        );
        CREATE INDEX IF NOT EXISTS idx_patient_chats_pharmacy ON public.patient_chats (pharmacy_id, updated_at DESC);

        CREATE TABLE IF NOT EXISTS public.patient_chat_messages (
          message_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          chat_id BIGINT NOT NULL REFERENCES public.patient_chats(chat_id) ON DELETE CASCADE,
          sender_user_id BIGINT NOT NULL,
          sender_role VARCHAR(20) NOT NULL CHECK (sender_role IN ('PATIENT', 'PHARMACY')),
          sender_email VARCHAR(255),
          message TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          edited_at TIMESTAMP WITH TIME ZONE
        );
        CREATE INDEX IF NOT EXISTS idx_patient_chat_messages_chat ON public.patient_chat_messages (chat_id, created_at);
      `);
            await this.pool.query(`
        CREATE TABLE IF NOT EXISTS public.marketplace_carts (
          cart_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          patient_id BIGINT NOT NULL UNIQUE REFERENCES public.patients(patient_id) ON DELETE CASCADE,
          pharmacy_id BIGINT REFERENCES public.pharmacies(pharmacy_id) ON DELETE SET NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
        );

        CREATE TABLE IF NOT EXISTS public.marketplace_cart_items (
          item_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          cart_id BIGINT NOT NULL REFERENCES public.marketplace_carts(cart_id) ON DELETE CASCADE,
          medicine_id BIGINT NOT NULL REFERENCES public.medicines(medicine_id) ON DELETE CASCADE,
          quantity INTEGER NOT NULL CHECK (quantity > 0),
          unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          CONSTRAINT uq_marketplace_cart_medicine UNIQUE (cart_id, medicine_id)
        );

        CREATE TABLE IF NOT EXISTS public.marketplace_orders (
          order_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          patient_id BIGINT NOT NULL REFERENCES public.patients(patient_id) ON DELETE RESTRICT,
          pharmacy_id BIGINT NOT NULL REFERENCES public.pharmacies(pharmacy_id) ON DELETE RESTRICT,
          status VARCHAR(30) DEFAULT 'PENDING' NOT NULL
            CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'READY_FOR_COLLECTION', 'COMPLETED', 'CANCELLED')),
          payment_method VARCHAR(30) NOT NULL CHECK (payment_method IN ('CASH_ON_COLLECTION', 'MOBILE_MONEY')),
          payment_status VARCHAR(20) DEFAULT 'PENDING' NOT NULL
            CHECK (payment_status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED')),
          mobile_money_provider VARCHAR(20) CHECK (mobile_money_provider IN ('MTN_MOMO', 'AIRTEL_MONEY')),
          payment_phone_number VARCHAR(25),
          subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
          total NUMERIC(12, 2) NOT NULL DEFAULT 0,
          rejection_reason TEXT,
          sale_id BIGINT REFERENCES public.sales(sale_id) ON DELETE SET NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_marketplace_orders_pharmacy ON public.marketplace_orders (pharmacy_id, status, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_marketplace_orders_patient ON public.marketplace_orders (patient_id, created_at DESC);

        CREATE TABLE IF NOT EXISTS public.marketplace_order_items (
          order_item_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          order_id BIGINT NOT NULL REFERENCES public.marketplace_orders(order_id) ON DELETE CASCADE,
          medicine_id BIGINT NOT NULL REFERENCES public.medicines(medicine_id) ON DELETE RESTRICT,
          quantity INTEGER NOT NULL CHECK (quantity > 0),
          unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
          subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0)
        );
        CREATE INDEX IF NOT EXISTS idx_marketplace_order_items_order ON public.marketplace_order_items (order_id);

        -- Prescription the patient attaches when ordering prescription-only medicine
        ALTER TABLE public.marketplace_orders ADD COLUMN IF NOT EXISTS prescription_reference VARCHAR(100);
        ALTER TABLE public.marketplace_orders ADD COLUMN IF NOT EXISTS prescription_image_path VARCHAR(500);

        -- Family member the order is for, when a family manager buys for someone else (NULL = the buyer).
        ALTER TABLE public.marketplace_orders
          ADD COLUMN IF NOT EXISTS ordered_for_patient_id BIGINT REFERENCES public.patients(patient_id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_marketplace_orders_ordered_for
          ON public.marketplace_orders (ordered_for_patient_id) WHERE ordered_for_patient_id IS NOT NULL;

        -- Family manager who placed the order while acting for this patient (NULL = the patient themself).
        ALTER TABLE public.marketplace_orders
          ADD COLUMN IF NOT EXISTS placed_by_patient_id BIGINT REFERENCES public.patients(patient_id) ON DELETE SET NULL;

        -- Product photos (uploaded by system admins, shown in the marketplace)
        ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS medicine_image_path VARCHAR(500);
      `);
            await this.pool.query(`
        ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS household_role VARCHAR(20);
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patients_household_role_check') THEN
            ALTER TABLE public.patients ADD CONSTRAINT patients_household_role_check
              CHECK (household_role IS NULL OR household_role IN ('FAMILY_HEAD', 'SPOUSE', 'OTHER_ADULT'));
          END IF;
        END $$;
      `);
            await this.pool.query(`
        ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS google_sub VARCHAR(255);
        CREATE UNIQUE INDEX IF NOT EXISTS uq_patients_google_sub ON public.patients (google_sub)
          WHERE google_sub IS NOT NULL;
      `);
            await this.pool.query(`
        ALTER TABLE public.patients ALTER COLUMN phone_number DROP NOT NULL;
        CREATE TABLE IF NOT EXISTS public.families (
          family_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          family_name VARCHAR(100),
          created_by BIGINT NOT NULL REFERENCES public.patients (patient_id) ON DELETE RESTRICT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        -- A patient belongs to at most one family.
        -- can_manage: heads and spouses with their own account manage the family.
        -- is_managed_profile: no login of their own (children, dependents); fully run by managers.
        CREATE TABLE IF NOT EXISTS public.family_members (
          family_member_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          family_id BIGINT NOT NULL REFERENCES public.families (family_id) ON DELETE CASCADE,
          patient_id BIGINT NOT NULL UNIQUE REFERENCES public.patients (patient_id) ON DELETE CASCADE,
          relationship VARCHAR(20) NOT NULL
            CHECK (relationship IN ('HEAD', 'SPOUSE', 'CHILD', 'PARENT', 'SIBLING', 'OTHER')),
          can_manage BOOLEAN NOT NULL DEFAULT FALSE,
          is_managed_profile BOOLEAN NOT NULL DEFAULT FALSE,
          added_by BIGINT REFERENCES public.patients (patient_id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_family_members_family ON public.family_members (family_id);

        -- Adults with their own account join only by accepting an invitation.
        CREATE TABLE IF NOT EXISTS public.family_invitations (
          invitation_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          family_id BIGINT NOT NULL REFERENCES public.families (family_id) ON DELETE CASCADE,
          invited_patient_id BIGINT NOT NULL REFERENCES public.patients (patient_id) ON DELETE CASCADE,
          relationship VARCHAR(20) NOT NULL
            CHECK (relationship IN ('SPOUSE', 'CHILD', 'PARENT', 'SIBLING', 'OTHER')),
          invited_by BIGINT REFERENCES public.patients (patient_id) ON DELETE SET NULL,
          status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
            CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
          responded_at TIMESTAMPTZ
        );
        CREATE UNIQUE INDEX IF NOT EXISTS uq_family_invitation_pending
          ON public.family_invitations (family_id, invited_patient_id) WHERE status = 'PENDING';
        CREATE INDEX IF NOT EXISTS idx_family_invitations_invited
          ON public.family_invitations (invited_patient_id) WHERE status = 'PENDING';
      `);
            await this.pool.query(`
        ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS pharmacy_id BIGINT REFERENCES public.pharmacies (pharmacy_id) ON DELETE CASCADE;
        ALTER TABLE public.medicines DROP CONSTRAINT IF EXISTS medicines_medicine_name_strength_dosage_form_brand_name_key;
        CREATE UNIQUE INDEX IF NOT EXISTS uq_medicines_pharmacy_scoped ON public.medicines
          (pharmacy_id, LOWER(medicine_name), COALESCE(LOWER(strength), ''), COALESCE(LOWER(dosage_form), ''), COALESCE(LOWER(brand_name), ''))
          WHERE pharmacy_id IS NOT NULL;
        CREATE UNIQUE INDEX IF NOT EXISTS uq_medicines_global_catalogue ON public.medicines
          (LOWER(medicine_name), COALESCE(LOWER(strength), ''), COALESCE(LOWER(dosage_form), ''), COALESCE(LOWER(brand_name), ''))
          WHERE pharmacy_id IS NULL;
        CREATE INDEX IF NOT EXISTS idx_medicines_pharmacy_id ON public.medicines (pharmacy_id);
      `);
            await this.pool.query(`
        ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS global_medicine_id BIGINT
          REFERENCES public.medicines (medicine_id) ON DELETE SET NULL;
        ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS source_pharmacy_id BIGINT
          REFERENCES public.pharmacies (pharmacy_id) ON DELETE SET NULL;
        ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS admin_reviewed BOOLEAN NOT NULL DEFAULT TRUE;
        CREATE INDEX IF NOT EXISTS idx_medicines_global_medicine_id ON public.medicines (global_medicine_id);
        CREATE UNIQUE INDEX IF NOT EXISTS uq_medicines_pharmacy_copy ON public.medicines (pharmacy_id, global_medicine_id)
          WHERE pharmacy_id IS NOT NULL AND global_medicine_id IS NOT NULL;
      `);
            await this.pool.query(`
        CREATE TABLE IF NOT EXISTS public.medicine_categories (
          category_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          category_name VARCHAR(100) NOT NULL,
          description TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE UNIQUE INDEX IF NOT EXISTS uq_medicine_categories_name ON public.medicine_categories (LOWER(category_name));
        INSERT INTO public.medicine_categories (category_name, description) VALUES
          ('Painkillers', 'Pain and fever relief (analgesics, antipyretics, NSAIDs)'),
          ('Antibiotics', 'Bacterial infections'),
          ('Antimalarials', 'Prevention and treatment of malaria'),
          ('Antifungals', 'Fungal infections'),
          ('Antivirals', 'Viral infections'),
          ('Antihistamines & allergy', 'Allergies, hay fever, itching'),
          ('Cough, cold & respiratory', 'Cough, cold, asthma and breathing'),
          ('Stomach & digestion', 'Acidity, ulcers, diarrhoea, constipation, nausea'),
          ('Heart & blood pressure', 'Hypertension, cholesterol, heart conditions'),
          ('Diabetes', 'Blood sugar control'),
          ('Vitamins & supplements', 'Vitamins, minerals, nutritional supplements'),
          ('Rehydration', 'Oral rehydration and electrolytes'),
          ('Skin care', 'Creams and ointments for skin conditions'),
          ('Other', 'Anything not covered by another category')
        ON CONFLICT DO NOTHING;

        ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS category_id BIGINT REFERENCES public.medicine_categories (category_id) ON DELETE SET NULL;
        -- What it treats, e.g. {Fever, Headache}; searchable.
        ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS indications TEXT[] NOT NULL DEFAULT '{}';
        -- Who may take it, in whole years (NULL = no limit), and how to take it.
        ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS min_age_years SMALLINT;
        ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS max_age_years SMALLINT;
        ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS dosage_notes TEXT;
        CREATE INDEX IF NOT EXISTS idx_medicines_category ON public.medicines (category_id);
        CREATE INDEX IF NOT EXISTS idx_medicines_indications ON public.medicines USING GIN (indications);
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'medicines_age_limits_check') THEN
            ALTER TABLE public.medicines ADD CONSTRAINT medicines_age_limits_check CHECK (
              (min_age_years IS NULL OR min_age_years BETWEEN 0 AND 130)
              AND (max_age_years IS NULL OR max_age_years BETWEEN 0 AND 130)
              AND (min_age_years IS NULL OR max_age_years IS NULL OR min_age_years <= max_age_years)
            );
          END IF;
        END $$;
      `);
            await this.pool.query(`
        DROP INDEX IF EXISTS public.idx_sales_receipt_num;
        DROP INDEX IF EXISTS public.uq_pharmacy_insurance;
        DROP INDEX IF EXISTS public.idx_inventory_pharmacy;
        DROP INDEX IF EXISTS public.idx_inventory_batches_pharmacy;

        CREATE INDEX IF NOT EXISTS idx_prescriptions_patient ON public.prescriptions (patient_id);
        CREATE INDEX IF NOT EXISTS idx_prescription_items_prescription ON public.prescription_items (prescription_id);
        CREATE INDEX IF NOT EXISTS idx_marketplace_order_items_medicine ON public.marketplace_order_items (medicine_id);
        CREATE INDEX IF NOT EXISTS idx_pharmacy_users_pharmacy ON public.pharmacy_users (pharmacy_id);
        CREATE INDEX IF NOT EXISTS idx_notifications_pharmacy ON public.notifications (pharmacy_id);
        CREATE INDEX IF NOT EXISTS idx_sales_pharmacy_user ON public.sales (pharmacy_user_id);
        CREATE INDEX IF NOT EXISTS idx_insurance_claims_sale ON public.insurance_claims (sale_id);
      `);
            const adminEmail = process.env.INITIAL_ADMIN_EMAIL;
            const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;
            if (adminEmail && adminPassword) {
                const existing = await this.pool.query('SELECT admin_id FROM public.admins WHERE LOWER(email) = $1 LIMIT 1', [adminEmail.toLowerCase()]);
                if (existing.rows.length === 0) {
                    const hash = await bcrypt.hash(adminPassword, 10);
                    await this.pool.query('INSERT INTO public.admins (full_name, phone_number, email, password_hash, is_active, must_change_password, role) VALUES ($1, $2, $3, $4, true, true, \'ADMIN\')', ['System Administrator', '+250000000000', adminEmail, hash]);
                    this.logger.log('Initial admin account seeded successfully.');
                }
            }
            this.logger.log('Database schema verification and migrations verified successfully.');
            return true;
        }
        catch (error) {
            this.logger.error('Error running database migrations: ' + error.message);
            return false;
        }
    }
};
DatabaseService = DatabaseService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [])
], DatabaseService);
export { DatabaseService };
//# sourceMappingURL=database.service.js.map