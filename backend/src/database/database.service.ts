import path from 'node:path';
import * as dotenvModule from 'dotenv';
const dotenv = (dotenvModule as any).default || dotenvModule;
if (dotenv && typeof dotenv.config === 'function') {
  dotenv.config();
  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
  dotenv.config({ path: path.resolve(process.cwd(), 'backend', '.env') });
}
import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import type { PoolClient, QueryResult } from 'pg';
import { seedTestPrescriptions } from './seeds/test-prescriptions.js';

const { Pool } = pg;

/**
 * Connections each server keeps open at most. The database plan allows only 20 in total (and
 * reserves some for itself), so one server must not take them all: a second server, a deploy
 * overlap or a script needs some too. Set DB_POOL_MAX to change it.
 */
const POOL_MAX = Math.max(1, Number(process.env.DB_POOL_MAX) || 8);

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool: pg.Pool;

  constructor() {
    const isSsl =
      process.env.DB_SSL === 'true' ||
      (process.env.DB_HOST &&
        process.env.DB_HOST !== 'localhost' &&
        process.env.DB_HOST !== '127.0.0.1') ||
      Boolean(process.env.DATABASE_URL);

    const poolConfig: pg.PoolConfig = process.env.DATABASE_URL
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

  async onModuleInit(): Promise<void> {
    try {
      const client = await this.pool.connect();
      this.logger.log('Successfully connected to PostgreSQL database.');
      client.release();
      await this.runMigrationsIfChanged();
      // Test data for checking prescription (Rx) verification; off unless asked for.
      if (process.env.SEED_TEST_PRESCRIPTIONS === 'true') {
        try {
          await seedTestPrescriptions(this.pool, this.logger);
        } catch (err: any) {
          this.logger.error(`Could not create test prescriptions: ${err.message}`);
        }
      }
    } catch (err: any) {
      this.logger.error(`Database connection error: ${err.message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
    this.logger.log('PostgreSQL connection pool closed.');
  }

  async query<T extends pg.QueryResultRow = any>(
    text: string,
    params?: any[],
  ): Promise<QueryResult<T>> {
    return this.pool.query<T>(text, params);
  }

  async getClient(): Promise<PoolClient> {
    return this.pool.connect();
  }

  async transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * The start-up schema checks below take a dozen trips to the database. They only need to run
   * when they (or the initial admin settings) changed since their last successful run, so a
   * fingerprint of them is stored; when it matches, start-up costs a single quick query.
   */
  private async runMigrationsIfChanged(): Promise<void> {
    const fingerprint = createHash('sha256')
      .update(this.runMigrations.toString())
      .update(`${process.env.INITIAL_ADMIN_EMAIL || ''}`)
      .digest('hex');

    try {
      const res = await this.pool.query<{ value: string }>(
        `SELECT value FROM public.app_schema_state WHERE key = 'migrations'`,
      );
      if (res.rows[0]?.value === fingerprint) {
        this.logger.log('Database schema is up to date.');
        return;
      }
    } catch {
      // First run with this check: the table doesn't exist yet.
    }

    if (!(await this.runMigrations())) return; // failed: try again on the next start

    try {
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS public.app_schema_state (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        )`);
      await this.pool.query(
        `INSERT INTO public.app_schema_state (key, value) VALUES ('migrations', $1)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP`,
        [fingerprint],
      );
    } catch (err: any) {
      this.logger.warn(`Could not record the schema fingerprint (checks will run again next start): ${err.message}`);
    }
  }

  /** Brings the schema up to date. Every statement is safe to run again. Returns false on failure. */
  private async runMigrations(): Promise<boolean> {
    try {
      // ============================================================
      // Migration 001: Patients auth updates and date of birth
      // ============================================================
      /* await this.pool.query(`
        ALTER TABLE public.patients 
          ADD COLUMN IF NOT EXISTS date_of_birth DATE,
          ADD COLUMN IF NOT EXISTS password_hash TEXT,
          ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE NOT NULL;
      */

      // ============================================================
      // Migration 002: Pharmacies auth and registration field updates
      // ============================================================
      /* await this.pool.query(`
        ALTER TABLE public.pharmacies 
          ALTER COLUMN location_address DROP NOT NULL,
          ALTER COLUMN latitude DROP NOT NULL,
          ALTER COLUMN longitude DROP NOT NULL;
      */

      /* await this.pool.query(`
        ALTER TABLE public.pharmacies 
          ADD COLUMN IF NOT EXISTS password_hash TEXT;
      */

      /* await this.pool.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'pharmacies_phone_number_key'
          ) THEN
            ALTER TABLE public.pharmacies ADD CONSTRAINT pharmacies_phone_number_key UNIQUE (phone_number);
          END IF;
        END $$;
      */

      // ============================================================
      // Migration 002b: Password resets table
      // ============================================================
      /* await this.pool.query(`
        CREATE TABLE IF NOT EXISTS public.password_resets (
            reset_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            email character varying(255) NOT NULL,
            user_type character varying(20) NOT NULL,
            user_id bigint NOT NULL,
            token_hash text NOT NULL,
            expires_at timestamp with time zone NOT NULL,
            used boolean DEFAULT false NOT NULL,
            created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_password_resets_token_hash ON public.password_resets (token_hash);
        CREATE INDEX IF NOT EXISTS idx_password_resets_email ON public.password_resets (email);
      */

      // ============================================================
      // Migration 003: Make patient email and national_id nullable
      // ============================================================
      // await this.pool.query(`
//   ALTER TABLE public.patients ALTER COLUMN email DROP NOT NULL;
// `);
// await this.pool.query(`
//   ALTER TABLE public.patients ALTER COLUMN national_id DROP NOT NULL;
// `);

      // ============================================================
      // Migration 004: Pharmacy extended fields (TIN, docs, verification)
      // ============================================================
      /* await this.pool.query(`
        ALTER TABLE public.pharmacies ADD COLUMN IF NOT EXISTS tin VARCHAR(9);
        ALTER TABLE public.pharmacies ADD COLUMN IF NOT EXISTS pharmacy_certificate_path TEXT;
        ALTER TABLE public.pharmacies ADD COLUMN IF NOT EXISTS rdb_certificate_path TEXT;
        ALTER TABLE public.pharmacies ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) DEFAULT 'PENDING' NOT NULL;
        ALTER TABLE public.pharmacies ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
        ALTER TABLE public.pharmacies ADD COLUMN IF NOT EXISTS verified_by BIGINT;
        ALTER TABLE public.pharmacies ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP WITH TIME ZONE;
      */

      /* await this.pool.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'pharmacies_tin_key'
          ) THEN
            ALTER TABLE public.pharmacies ADD CONSTRAINT pharmacies_tin_key UNIQUE (tin);
          END IF;
        END $$;
      */

      // ============================================================
      // Migration 005: Admins table
      // ============================================================
      /* await this.pool.query(`
        CREATE TABLE IF NOT EXISTS public.admins (
          admin_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          full_name VARCHAR(150) NOT NULL,
          phone_number VARCHAR(25) NOT NULL,
          email VARCHAR(255) NOT NULL,
          password_hash TEXT NOT NULL,
          is_active BOOLEAN DEFAULT TRUE NOT NULL,
          must_change_password BOOLEAN DEFAULT TRUE NOT NULL,
          role VARCHAR(20) DEFAULT 'ADMIN' NOT NULL,
          created_by BIGINT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          CONSTRAINT admins_email_key UNIQUE (email),
          CONSTRAINT admins_phone_number_key UNIQUE (phone_number)
        );
      */

      // ============================================================
      // Migration 006: Admin activity logs
      // ============================================================
      /* await this.pool.query(`
        CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
          log_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          admin_id BIGINT NOT NULL,
          action VARCHAR(100) NOT NULL,
          target_type VARCHAR(50),
          target_id BIGINT,
          details JSONB,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
        );
      */

         // ============================================================
      // Patient <-> pharmacy chat (used by patients and pharmacy-messaging)
      // ============================================================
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

      // ============================================================
      // Marketplace: patient carts and orders placed with a pharmacy
      // ============================================================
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

      // Patients: role in their household. Family heads and spouses can build the family tree.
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

      // Patients who sign in with Google: their Google account ID ("sub", never changes).
      await this.pool.query(`
        ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS google_sub VARCHAR(255);
        CREATE UNIQUE INDEX IF NOT EXISTS uq_patients_google_sub ON public.patients (google_sub)
          WHERE google_sub IS NOT NULL;
      `);

      // Families: a family head or spouse manages the members (with full privileges over them).
      // Children and other dependents often have no phone, so patients' phone becomes optional
      // (still unique; self-registration still requires one).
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

      // Medicine ownership (Migration 010's medicines part; the original sits in a commented-out
      // block and never ran). pharmacy_id NULL = shared catalogue managed by admins;
      // set = a medicine a pharmacy added for itself.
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

      // A pharmacy's own catalogue entry is linked to the global medicine it was synced to
      // (global_medicine_id). Global medicines added through a pharmacy remember which one
      // (source_pharmacy_id) and stay "not reviewed" until an admin edits them.
      // Existing medicines count as reviewed.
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

      // Medicine categories (e.g. Painkillers), what a medicine treats, who may take it, how.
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

      // ============================================================
      // Migration 007: Inventory Management and Transactions
      // ============================================================
      /* await this.pool.query(`
        ALTER TABLE public.inventory_batches 
          ADD COLUMN IF NOT EXISTS reorder_level INTEGER DEFAULT 10 NOT NULL,
          ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'ACTIVE' NOT NULL;

        CREATE TABLE IF NOT EXISTS public.inventory_transactions (
          transaction_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          inventory_id BIGINT NOT NULL REFERENCES public.inventory_batches(inventory_id) ON DELETE CASCADE,
          pharmacy_id BIGINT NOT NULL REFERENCES public.pharmacies(pharmacy_id) ON DELETE CASCADE,
          pharmacy_user_id BIGINT REFERENCES public.pharmacy_users(pharmacy_user_id) ON DELETE SET NULL,
          transaction_type VARCHAR(50) NOT NULL,
          quantity INTEGER NOT NULL,
          previous_quantity INTEGER NOT NULL,
          new_quantity INTEGER NOT NULL,
          reason TEXT NOT NULL,
          notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_inventory_batches_pharmacy ON public.inventory_batches (pharmacy_id);
        CREATE INDEX IF NOT EXISTS idx_inventory_batches_pharm_med ON public.inventory_batches (pharmacy_id, medicine_id);
        CREATE INDEX IF NOT EXISTS idx_inventory_batches_expiry ON public.inventory_batches (pharmacy_id, expiry_date);
        CREATE INDEX IF NOT EXISTS idx_inventory_batches_batch_num ON public.inventory_batches (batch_number);

        CREATE INDEX IF NOT EXISTS idx_inventory_tx_inventory_id ON public.inventory_transactions (inventory_id);
        CREATE INDEX IF NOT EXISTS idx_inventory_tx_pharmacy_id ON public.inventory_transactions (pharmacy_id);
        CREATE INDEX IF NOT EXISTS idx_inventory_tx_created_at ON public.inventory_transactions (created_at);
        CREATE INDEX IF NOT EXISTS idx_inventory_tx_type ON public.inventory_transactions (transaction_type);

        INSERT INTO public.medicines (medicine_name, generic_name, brand_name, strength, dosage_form, description, requires_prescription)
        SELECT m.medicine_name, m.generic_name, m.brand_name, m.strength, m.dosage_form, m.description, m.requires_prescription
        FROM (VALUES
          ('Paracetamol 500mg Tablets', 'Paracetamol', 'Panadol', '500mg', 'Tablet', 'Analgesic and antipyretic for mild to moderate pain and fever.', false),
          ('Amoxicillin 500mg Capsules', 'Amoxicillin', 'Amoxil', '500mg', 'Capsule', 'Broad-spectrum penicillin antibiotic for bacterial infections.', true),
          ('Ibuprofen 400mg Tablets', 'Ibuprofen', 'Brufen', '400mg', 'Tablet', 'Non-steroidal anti-inflammatory drug (NSAID) for pain and inflammation.', false),
          ('Metformin 500mg Tablets', 'Metformin HCl', 'Glucophage', '500mg', 'Tablet', 'Oral antihyperglycemic agent for Type 2 Diabetes.', true),
          ('Omeprazole 20mg Capsules', 'Omeprazole', 'Losec', '20mg', 'Capsule', 'Proton pump inhibitor for acid reflux, GERD, and ulcers.', false),
          ('Ciprofloxacin 500mg Tablets', 'Ciprofloxacin', 'Cipro', '500mg', 'Tablet', 'Fluoroquinolone antibiotic for serious bacterial infections.', true),
          ('Cetirizine 10mg Tablets', 'Cetirizine HCl', 'Zyrtec', '10mg', 'Tablet', 'Second-generation antihistamine for allergic rhinitis and urticaria.', false),
          ('Azithromycin 500mg Tablets', 'Azithromycin', 'Zithromax', '500mg', 'Tablet', 'Macrolide antibiotic for respiratory and skin infections.', true),
          ('Amlodipine 5mg Tablets', 'Amlodipine Besylate', 'Norvasc', '5mg', 'Tablet', 'Calcium channel blocker for hypertension and angina.', true),
          ('Atorvastatin 20mg Tablets', 'Atorvastatin Calcium', 'Lipitor', '20mg', 'Tablet', 'Statin HMG-CoA reductase inhibitor for hypercholesterolemia.', true),
          ('Losartan 50mg Tablets', 'Losartan Potassium', 'Cozaar', '50mg', 'Tablet', 'Angiotensin II receptor blocker (ARB) for hypertension.', true),
          ('Salbutamol 100mcg Inhaler', 'Salbutamol / Albuterol', 'Ventolin', '100mcg/dose', 'Inhaler', 'Short-acting beta-2 agonist bronchodilator for asthma and COPD.', true),
          ('Artemether / Lumefantrine Tablets', 'Artemether + Lumefantrine', 'Coartem', '20/120mg', 'Tablet', 'First-line ACT antimalarial for uncomplicated Plasmodium falciparum malaria.', true),
          ('Oral Rehydration Salts (ORS)', 'Oral Rehydration Salts', 'Electral', '20.5g sachet', 'Powder for Solution', 'WHO formulation oral rehydration therapy for dehydration.', false),
          ('Diclofenac Sodium 50mg Tablets', 'Diclofenac Sodium', 'Voltaren', '50mg', 'Tablet', 'NSAID for joint pain, arthritis, and acute musculoskeletal pain.', true)
        ) AS m(medicine_name, generic_name, brand_name, strength, dosage_form, description, requires_prescription)
        WHERE NOT EXISTS (SELECT 1 FROM public.medicines LIMIT 1);
      */

      // ============================================================
      // Migration 008: Sales and Billing Management Schema
      // ============================================================
      /* await this.pool.query(`
        CREATE TABLE IF NOT EXISTS public.insurance_providers (
          provider_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          provider_name VARCHAR(150) NOT NULL UNIQUE,
          provider_code VARCHAR(50) NOT NULL UNIQUE,
          contact_email VARCHAR(255),
          contact_phone VARCHAR(50),
          default_coverage_percentage NUMERIC(5,2) DEFAULT 75.00 NOT NULL,
          is_active BOOLEAN DEFAULT TRUE NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
        );

        CREATE TABLE IF NOT EXISTS public.patient_insurances (
          patient_insurance_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          patient_id BIGINT NOT NULL REFERENCES public.patients(patient_id) ON DELETE CASCADE,
          provider_id BIGINT NOT NULL REFERENCES public.insurance_providers(provider_id) ON DELETE RESTRICT,
          card_number VARCHAR(100) NOT NULL,
          coverage_percentage NUMERIC(5,2) DEFAULT 75.00 NOT NULL,
          expiry_date DATE,
          is_active BOOLEAN DEFAULT TRUE NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          CONSTRAINT uq_patient_provider_card UNIQUE (patient_id, provider_id, card_number)
        );

        CREATE TABLE IF NOT EXISTS public.sales (
          sale_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          pharmacy_id BIGINT NOT NULL REFERENCES public.pharmacies(pharmacy_id) ON DELETE RESTRICT,
          pharmacy_user_id BIGINT REFERENCES public.pharmacy_users(pharmacy_user_id) ON DELETE SET NULL,
          patient_id BIGINT REFERENCES public.patients(patient_id) ON DELETE SET NULL,
          prescription_id BIGINT REFERENCES public.prescriptions(prescription_id) ON DELETE SET NULL,
          receipt_number VARCHAR(50) NOT NULL UNIQUE,
          customer_type VARCHAR(20) DEFAULT 'WALK_IN' NOT NULL,
          customer_name VARCHAR(150),
          customer_phone VARCHAR(50),
          payment_category VARCHAR(20) NOT NULL,
          provider_id BIGINT REFERENCES public.insurance_providers(provider_id) ON DELETE SET NULL,
          insurance_card_number VARCHAR(100),
          total_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
          discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
          net_total_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
          patient_contribution NUMERIC(12,2) NOT NULL DEFAULT 0.00,
          insurance_contribution NUMERIC(12,2) NOT NULL DEFAULT 0.00,
          amount_paid NUMERIC(12,2) NOT NULL DEFAULT 0.00,
          outstanding_balance NUMERIC(12,2) NOT NULL DEFAULT 0.00,
          payment_status VARCHAR(20) DEFAULT 'PAID' NOT NULL,
          sale_status VARCHAR(20) DEFAULT 'COMPLETED' NOT NULL,
          cancellation_reason TEXT,
          cancelled_by BIGINT REFERENCES public.pharmacy_users(pharmacy_user_id) ON DELETE SET NULL,
          cancelled_at TIMESTAMP WITH TIME ZONE,
          notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
        );

        CREATE TABLE IF NOT EXISTS public.sale_items (
          sale_item_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          sale_id BIGINT NOT NULL REFERENCES public.sales(sale_id) ON DELETE CASCADE,
          inventory_id BIGINT NOT NULL REFERENCES public.inventory_batches(inventory_id) ON DELETE RESTRICT,
          medicine_id BIGINT NOT NULL REFERENCES public.medicines(medicine_id) ON DELETE RESTRICT,
          batch_number VARCHAR(100) NOT NULL,
          quantity INTEGER NOT NULL CHECK (quantity > 0),
          unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
          subtotal NUMERIC(12,2) NOT NULL,
          is_insurance_covered BOOLEAN DEFAULT TRUE NOT NULL,
          coverage_percentage NUMERIC(5,2) DEFAULT 0.00 NOT NULL,
          insurance_contribution NUMERIC(12,2) DEFAULT 0.00 NOT NULL,
          patient_contribution NUMERIC(12,2) NOT NULL,
          returned_quantity INTEGER DEFAULT 0 NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
        );

        CREATE TABLE IF NOT EXISTS public.payments (
          payment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          sale_id BIGINT NOT NULL REFERENCES public.sales(sale_id) ON DELETE CASCADE,
          pharmacy_id BIGINT NOT NULL REFERENCES public.pharmacies(pharmacy_id) ON DELETE RESTRICT,
          amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
          payment_method VARCHAR(50) NOT NULL,
          payment_reference VARCHAR(100),
          payer_type VARCHAR(20) NOT NULL,
          received_by BIGINT REFERENCES public.pharmacy_users(pharmacy_user_id) ON DELETE SET NULL,
          notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
        );

        CREATE TABLE IF NOT EXISTS public.insurance_claims (
          claim_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          sale_id BIGINT NOT NULL REFERENCES public.sales(sale_id) ON DELETE CASCADE,
          pharmacy_id BIGINT NOT NULL REFERENCES public.pharmacies(pharmacy_id) ON DELETE RESTRICT,
          provider_id BIGINT NOT NULL REFERENCES public.insurance_providers(provider_id) ON DELETE RESTRICT,
          claim_number VARCHAR(100) NOT NULL UNIQUE,
          patient_id BIGINT REFERENCES public.patients(patient_id) ON DELETE SET NULL,
          insurance_card_number VARCHAR(100) NOT NULL,
          total_claimed_amount NUMERIC(12,2) NOT NULL,
          approved_amount NUMERIC(12,2) DEFAULT 0.00 NOT NULL,
          paid_amount NUMERIC(12,2) DEFAULT 0.00 NOT NULL,
          claim_status VARCHAR(20) DEFAULT 'PENDING' NOT NULL,
          rejection_reason TEXT,
          submission_date TIMESTAMP WITH TIME ZONE,
          settlement_date TIMESTAMP WITH TIME ZONE,
          notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_sales_pharmacy_id ON public.sales (pharmacy_id);
        CREATE INDEX IF NOT EXISTS idx_sales_patient_id ON public.sales (patient_id);
        CREATE INDEX IF NOT EXISTS idx_sales_receipt_num ON public.sales (receipt_number);
        CREATE INDEX IF NOT EXISTS idx_sales_created_at ON public.sales (created_at);
        CREATE INDEX IF NOT EXISTS idx_sales_payment_category ON public.sales (payment_category);
        CREATE INDEX IF NOT EXISTS idx_sales_payment_status ON public.sales (payment_status);

        CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON public.sale_items (sale_id);
        CREATE INDEX IF NOT EXISTS idx_sale_items_medicine_id ON public.sale_items (medicine_id);
        CREATE INDEX IF NOT EXISTS idx_sale_items_inventory_id ON public.sale_items (inventory_id);

        CREATE INDEX IF NOT EXISTS idx_payments_sale_id ON public.payments (sale_id);
        CREATE INDEX IF NOT EXISTS idx_payments_pharmacy_id ON public.payments (pharmacy_id);

        CREATE INDEX IF NOT EXISTS idx_insurance_claims_pharmacy ON public.insurance_claims (pharmacy_id);
        CREATE INDEX IF NOT EXISTS idx_insurance_claims_provider ON public.insurance_claims (provider_id);
        CREATE INDEX IF NOT EXISTS idx_insurance_claims_status ON public.insurance_claims (claim_status);

        // ============================================================
        // Migration 009: Sales Officers and Assignments tables
        // ============================================================
                // Migration 009: Sales Officers and Assignments tables
        await this.pool.query('CREATE TABLE IF NOT EXISTS public.sales_officers (sales_officer_id SERIAL PRIMARY KEY, pharmacy_id INT NOT NULL REFERENCES public.pharmacies (pharmacy_id) ON DELETE CASCADE, full_name VARCHAR(150) NOT NULL, email VARCHAR(255) UNIQUE NOT NULL, phone VARCHAR(50));');
                await this.pool.query('CREATE TABLE IF NOT EXISTS public.pharmacy_assignments (assignment_id SERIAL PRIMARY KEY, pharmacy_id INT NOT NULL REFERENCES public.pharmacies (pharmacy_id) ON DELETE CASCADE, title VARCHAR(200) NOT NULL, description TEXT, due_date DATE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);');
        await this.pool.query('INSERT INTO public.insurance_providers (provider_name, provider_code, default_coverage_percentage, contact_phone, contact_email) SELECT p.provider_name, p.provider_code, p.default_coverage_percentage, p.contact_phone, p.contact_email FROM (VALUES (\'RSSB / RAMA\',\'RSSB\',85.00,\'+250252598400\',\'info@rssb.rw\'),(\'MMI (Military Medical Insurance)\',\'MMI\',85.00,\'+250252585250\',\'info@mmi.gov.rw\'),(\'Mutuelle de Santé (CBHI)\',\'CBHI\',90.00,\'+250252598400\',\'cbhi@rssb.rw\'),(\'Radiant Insurance Company\',\'RADIANT\',80.00,\'+250788100100\',\'info@radiant.rw\'),(\'Sanlam Vie & Assurance Rwanda\',\'SANLAM\',80.00,\'+250252575253\',\'rwanda@sanlam.com\'),(\'Britam Insurance Rwanda\',\'BRITAM\',75.00,\'+250788383800\',\'contact@britam.rw\'),(\'Prime Insurance Ltd\',\'PRIME\',75.00,\'+250788308444\',\'info@prime.rw\'),(\'UAP Insurance Rwanda\',\'UAP\',80.00,\'+250252503504\',\'uap@uap.co.rw\')) AS p(provider_name, provider_code, default_coverage_percentage, contact_phone, contact_email) WHERE NOT EXISTS (SELECT 1 FROM public.insurance_providers LIMIT 1)');

      // ============================================================
      // Migration 006: System Improvements (Locations, Prices, Packaging, Pharmacy Patients)
      // ============================================================
      await this.pool.query(
  'ALTER TABLE public.pharmacies ADD COLUMN IF NOT EXISTS location_address TEXT;' +
  'ALTER TABLE public.pharmacies ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 7);' +
  'ALTER TABLE public.pharmacies ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 7);' +
  'ALTER TABLE public.inventory_batches ADD COLUMN IF NOT EXISTS purchase_price NUMERIC(12, 2);' +
  'ALTER TABLE public.inventory_batches ADD COLUMN IF NOT EXISTS selling_price NUMERIC(12, 2);' +
  'UPDATE public.inventory_batches SET purchase_price = unit_price WHERE purchase_price IS NULL AND unit_price IS NOT NULL;' +
  'UPDATE public.inventory_batches SET selling_price = unit_price WHERE selling_price IS NULL AND unit_price IS NOT NULL;' +
  'CREATE TABLE IF NOT EXISTS public.medicine_packaging (' +
  'packaging_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,' +
  'medicine_id BIGINT NOT NULL REFERENCES public.medicines(medicine_id) ON DELETE CASCADE,' +
  'package_name VARCHAR(100) NOT NULL,' +
  'package_unit VARCHAR(50) NOT NULL,' +
  'units_per_package INTEGER NOT NULL CHECK (units_per_package > 0),' +
  'price_per_package NUMERIC(12, 2),' +
  'is_default BOOLEAN DEFAULT FALSE NOT NULL,' +
  'created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,' +
  'updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,' +
  'CONSTRAINT uq_medicine_packaging UNIQUE (medicine_id, package_name)' +
  ');' +
  'CREATE INDEX IF NOT EXISTS idx_medicine_packaging_med_id ON public.medicine_packaging (medicine_id);' +
  'CREATE TABLE IF NOT EXISTS public.pharmacy_patients (' +
  'pharmacy_patient_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,' +
  'pharmacy_id BIGINT NOT NULL REFERENCES public.pharmacies(pharmacy_id) ON DELETE CASCADE,' +
  'patient_id BIGINT NOT NULL REFERENCES public.patients(patient_id) ON DELETE CASCADE,' +
  'registered_by BIGINT REFERENCES public.pharmacy_users(pharmacy_user_id) ON DELETE SET NULL,' +
  'created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,' +
  'CONSTRAINT uq_pharmacy_patient UNIQUE (pharmacy_id, patient_id)' +
  ');' +
  'CREATE INDEX IF NOT EXISTS idx_pharmacy_patients_pharmacy ON public.pharmacy_patients (pharmacy_id);' +
  'CREATE INDEX IF NOT EXISTS idx_pharmacy_patients_patient ON public.pharmacy_patients (patient_id);' +
  'INSERT INTO public.pharmacy_patients (pharmacy_id, patient_id) SELECT DISTINCT pharmacy_id, patient_id FROM public.sales WHERE patient_id IS NOT NULL ON CONFLICT (pharmacy_id, patient_id) DO NOTHING;' +
  'ALTER TABLE public.patient_insurances ALTER COLUMN card_number DROP NOT NULL;' +
  'ALTER TABLE public.insurance_claims ALTER COLUMN insurance_card_number DROP NOT NULL;' +
  'ALTER TABLE public.sale_items ADD COLUMN IF NOT EXISTS packaging_name VARCHAR(100);' +
  'ALTER TABLE public.sale_items ADD COLUMN IF NOT EXISTS package_quantity INTEGER;' +
  'ALTER TABLE public.sale_items ADD COLUMN IF NOT EXISTS units_per_package INTEGER DEFAULT 1;'
);

      // ============================================================
      // Migration 010: Pharmacy Data Isolation (Medicines, Stock, Insurances)
      // ============================================================
      await this.pool.query(
        'ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS pharmacy_id BIGINT REFERENCES public.pharmacies(pharmacy_id) ON DELETE CASCADE;' +
        'ALTER TABLE public.medicines DROP CONSTRAINT IF EXISTS medicines_medicine_name_strength_dosage_form_brand_name_key;' +
        'CREATE UNIQUE INDEX IF NOT EXISTS uq_medicines_pharmacy_scoped ON public.medicines (pharmacy_id, LOWER(medicine_name), COALESCE(LOWER(strength), \'\'), COALESCE(LOWER(dosage_form), \'\'), COALESCE(LOWER(brand_name), \'\')) WHERE pharmacy_id IS NOT NULL;' +
        'CREATE UNIQUE INDEX IF NOT EXISTS uq_medicines_global_catalogue ON public.medicines (LOWER(medicine_name), COALESCE(LOWER(strength), \'\'), COALESCE(LOWER(dosage_form), \'\'), COALESCE(LOWER(brand_name), \'\')) WHERE pharmacy_id IS NULL;' +
        'CREATE INDEX IF NOT EXISTS idx_medicines_pharmacy_id ON public.medicines (pharmacy_id);' +
        'CREATE TABLE IF NOT EXISTS public.pharmacy_insurances (' +
        'pharmacy_insurance_id BIGSERIAL PRIMARY KEY,' +
        'pharmacy_id BIGINT NOT NULL REFERENCES public.pharmacies(pharmacy_id) ON DELETE CASCADE,' +
        'insurance_id BIGINT NOT NULL REFERENCES public.insurance_providers(provider_id) ON DELETE RESTRICT,' +
        'coverage_percentage NUMERIC(5,2) NOT NULL CHECK (coverage_percentage >= 0 AND coverage_percentage <= 100),' +
        'is_active BOOLEAN DEFAULT TRUE NOT NULL,' +
        'created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,' +
        'updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,' +
        'CONSTRAINT uq_pharmacy_insurances UNIQUE (pharmacy_id, insurance_id)' +
        ');' +
        'DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = \'uq_pharmacy_insurances\') THEN ALTER TABLE public.pharmacy_insurances ADD CONSTRAINT uq_pharmacy_insurances UNIQUE (pharmacy_id, insurance_id); END IF; END $$;' +
        'CREATE INDEX IF NOT EXISTS idx_pharmacy_insurances_pharmacy ON public.pharmacy_insurances (pharmacy_id);' +
        'CREATE INDEX IF NOT EXISTS idx_inventory_batches_pharm_med ON public.inventory_batches (pharmacy_id, medicine_id);' +
        'CREATE INDEX IF NOT EXISTS idx_inventory_batches_batch_num ON public.inventory_batches (pharmacy_id, batch_number);' +
        'CREATE INDEX IF NOT EXISTS idx_inventory_tx_pharmacy_id ON public.inventory_transactions (pharmacy_id);'
      );
      // Patient <-> pharmacy chat (used by patients and pharmacy-messaging)
      // ============================================================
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


      // ============================================================
      // Migration 007: Staff Management, RBAC, and Activity Logs
      // ============================================================
      /* await this.pool.query(`
        ALTER TABLE public.pharmacy_users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(25);
        ALTER TABLE public.pharmacy_users ADD COLUMN IF NOT EXISTS created_by BIGINT;
        ALTER TABLE public.pharmacy_users DROP CONSTRAINT IF EXISTS pharmacy_users_created_by_fkey;
        ALTER TABLE public.pharmacy_users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL;
        ALTER TABLE public.pharmacy_users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE public.pharmacy_users ALTER COLUMN email DROP NOT NULL;
        ALTER TABLE public.pharmacy_users ALTER COLUMN password_hash DROP NOT NULL;

        -- Drop old check constraint on role to allow new RBAC roles
        ALTER TABLE public.pharmacy_users DROP CONSTRAINT IF EXISTS pharmacy_users_role_check;
        ALTER TABLE public.pharmacy_users ADD CONSTRAINT pharmacy_users_role_check 
          CHECK (role IN ('PHARMACY_ADMIN', 'PHARMACIST', 'SALES_OFFICER', 'OWNER', 'CASHIER', 'PHARMACY'));

        UPDATE public.pharmacy_users 
        SET role = 'PHARMACY_ADMIN' 
        WHERE role = 'OWNER' OR role = 'PHARMACY';

        ALTER TABLE public.password_resets ADD COLUMN IF NOT EXISTS purpose VARCHAR(30) DEFAULT 'PASSWORD_RESET' NOT NULL;
        ALTER TABLE public.password_resets ADD COLUMN IF NOT EXISTS code VARCHAR(30);

        CREATE INDEX IF NOT EXISTS idx_password_resets_code ON public.password_resets (code);
        CREATE INDEX IF NOT EXISTS idx_password_resets_purpose ON public.password_resets (purpose);

        CREATE TABLE IF NOT EXISTS public.pharmacy_user_activity_logs (
          log_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          pharmacy_id BIGINT NOT NULL REFERENCES public.pharmacies(pharmacy_id) ON DELETE CASCADE,
          pharmacy_user_id BIGINT REFERENCES public.pharmacy_users(pharmacy_user_id) ON DELETE SET NULL,
          action VARCHAR(100) NOT NULL,
          target_type VARCHAR(50),
          target_id BIGINT,
          details JSONB,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_pharmacy_activity_logs_pharmacy ON public.pharmacy_user_activity_logs (pharmacy_id);
        CREATE INDEX IF NOT EXISTS idx_pharmacy_activity_logs_user ON public.pharmacy_user_activity_logs (pharmacy_user_id);
        CREATE INDEX IF NOT EXISTS idx_pharmacy_activity_logs_action ON public.pharmacy_user_activity_logs (action);
        CREATE INDEX IF NOT EXISTS idx_pharmacy_activity_logs_created_at ON public.pharmacy_user_activity_logs (created_at);
      */

      // ============================================================
      // Index tidy-up (from a database health check, Dec 2026)
      // ============================================================
      // Duplicates: each slowed every write for nothing. The uniqueness rules they shadowed stay
      // (sales_receipt_number_key, uq_pharmacy_insurances), and inventory_batches keeps
      // (pharmacy_id, medicine_id) and (pharmacy_id, expiry_date), which start with pharmacy_id.
      // Missing: indexes on foreign keys that frequent queries filter or join on.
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

      // ============================================================
      // Seed: Initial admin account from env vars
      // ============================================================
      const adminEmail = process.env.INITIAL_ADMIN_EMAIL;
      const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;
      if (adminEmail && adminPassword) {
        const existing = await this.pool.query(
          'SELECT admin_id FROM public.admins WHERE LOWER(email) = $1 LIMIT 1',
          [adminEmail.toLowerCase()],
        );
        if (existing.rows.length === 0) {
          const hash = await bcrypt.hash(adminPassword, 10);
          await this.pool.query(
            'INSERT INTO public.admins (full_name, phone_number, email, password_hash, is_active, must_change_password, role) VALUES ($1, $2, $3, $4, true, true, \'ADMIN\')',
            ['System Administrator', '+250000000000', adminEmail, hash],
          );
          this.logger.log('Initial admin account seeded successfully.');
        }
      }

      this.logger.log('Database schema verification and migrations verified successfully.');
      return true;
    } catch (error: any) {
      this.logger.error('Error running database migrations: ' + error.message);
      return false;
    }
  }
}