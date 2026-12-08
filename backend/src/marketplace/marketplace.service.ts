
import {
  Injectable,
  Optional,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service.js';
import { PatientsService } from '../patients/patients.service.js';
import { UploadService } from '../upload/upload.service.js';
import { rankByFuzzy } from '../common/utils/fuzzy-match.js';
import { matchPrescriptionText, type CatalogueEntry } from '../common/utils/prescription-match.js';
import { CacheService, CACHE_TTL, CATALOGUE_CACHE } from '../cache/cache.service.js';
import { ageOn } from '../common/utils/age.js';
import { ageLimitProblems } from '../common/utils/age-limits.js';
import {
  getPrescriptionBalance,
  prescriptionQuantityProblems,
} from '../common/utils/prescription-balance.js';

type PaymentMethod = 'CASH_ON_COLLECTION' | 'MOBILE_MONEY';
type MobileMoneyProvider = 'MTN_MOMO' | 'AIRTEL_MONEY';

// A batch a patient can order: in stock, switched on online, not expired,
// at an active approved pharmacy. Used inside correlated subqueries on medicines.
const STOCK_FILTER = `
  ib.medicine_id = medicines.medicine_id
  AND ib.quantity > 0
  AND ib.status = 'ACTIVE'
  AND (ib.expiry_date IS NULL OR ib.expiry_date >= CURRENT_DATE)
  AND p.is_active = TRUE
  AND p.verification_status = 'APPROVED'
`;
const IN_STOCK_SOMEWHERE = `EXISTS (
  SELECT 1 FROM public.inventory_batches ib
  JOIN public.pharmacies p ON p.pharmacy_id = ib.pharmacy_id
  WHERE ${STOCK_FILTER}
)`;

// Units of a medicine already promised to open online orders at a pharmacy. They are still
// on the shelf (stock comes off when the order is collected) but can't be ordered again.
const RESERVED_FOR_ORDERS = (pharmacyIdExpr: string, medicineIdExpr: string) => `COALESCE((
  SELECT SUM(oi.quantity)
  FROM public.marketplace_order_items oi
  JOIN public.marketplace_orders o ON o.order_id = oi.order_id
  WHERE o.pharmacy_id = ${pharmacyIdExpr}
    AND oi.medicine_id = ${medicineIdExpr}
    AND o.status IN ('PENDING', 'ACCEPTED', 'READY_FOR_COLLECTION')
), 0)`;

@Injectable()
export class MarketplaceService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly patientsService: PatientsService,
    private readonly uploadService: UploadService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  /**
   * The catalogue reads below are the same for every patient, so they are cached in Redis
   * for a minute. Writes that change stock or prices clear the cache straight away.
   */
  private cached<T>(key: string, load: () => Promise<T>): Promise<T> {
    return this.cache ? this.cache.wrap(CATALOGUE_CACHE, key, CACHE_TTL.catalogue, load) : load();
  }

  private validatePositiveInteger(value: unknown, field: string): number {
    const parsed = Number(value);

    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
      throw new BadRequestException(
        `${field} must be a positive integer.`,
      );
    }

    return parsed;
  }

  private async lockPatientCart(client: any, patientId: number) {
    await client.query(
      `
        INSERT INTO public.marketplace_carts (patient_id)
        VALUES ($1)
        ON CONFLICT (patient_id) DO NOTHING
      `,
      [patientId],
    );

    const result = await client.query(
      `
        SELECT cart_id, patient_id, pharmacy_id
        FROM public.marketplace_carts
        WHERE patient_id = $1
        FOR UPDATE
      `,
      [patientId],
    );

    if (result.rows.length === 0) {
      throw new NotFoundException('Patient cart could not be created.');
    }

    return result.rows[0];
  }

  private async getAvailableStock(
    client: any,
    pharmacyId: number,
    medicineId: number,
  ) {
    const result = await client.query(
      `
        SELECT
          GREATEST(
            COALESCE(SUM(ib.quantity), 0) - ${RESERVED_FOR_ORDERS('$1', '$2')},
            0
          )::INTEGER AS available_quantity,
          MIN(COALESCE(ib.selling_price, ib.unit_price)) AS unit_price
        FROM public.inventory_batches ib
        INNER JOIN public.pharmacies p
          ON p.pharmacy_id = ib.pharmacy_id
        WHERE ib.pharmacy_id = $1
          AND ib.medicine_id = $2
          AND ib.quantity > 0
          AND ib.status = 'ACTIVE'
          AND (
            ib.expiry_date IS NULL
            OR ib.expiry_date >= CURRENT_DATE
          )
          AND p.is_active = TRUE
          AND p.verification_status = 'APPROVED'
      `,
      [pharmacyId, medicineId],
    );

    return result.rows[0];
  }

  /**
   * Browse the central medicine catalogue.
   */
  async getMedicines(
    search?: string,
    limitInput?: string,
    offsetInput?: string,
  ) {
    const limit = limitInput === undefined ? 20 : Number(limitInput);
    const offset = offsetInput === undefined ? 0 : Number(offsetInput);

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException(
        'Limit must be an integer between 1 and 100.',
      );
    }

    if (!Number.isInteger(offset) || offset < 0) {
      throw new BadRequestException(
        'Offset must be a non-negative integer.',
      );
    }

    const searchTerm = search?.trim();

    if (searchTerm !== undefined && searchTerm.length > 150) {
      throw new BadRequestException(
        'Search term cannot exceed 150 characters.',
      );
    }

    // "Paracetamol", "paracetamol " and "PARACETAMOL" rank the same, so they share one entry.
    const normalizedSearch = (searchTerm ?? '').toLowerCase().replace(/\s+/g, ' ');
    return this.cached(`medicines:${limit}:${offset}:${normalizedSearch}`, () =>
      this.loadMedicinesPage(searchTerm, limit, offset),
    );
  }

  private async loadMedicinesPage(searchTerm: string | undefined, limit: number, offset: number) {
    let pageIds: number[] | null = null; // null = no search, list everything
    let total: number;

    if (searchTerm) {
      // Typo tolerant: "paractmol" still finds Paracetamol. The in-stock catalogue is small,
      // so rank the names here and load only the requested page.
      const candidates = await this.databaseService.query(
        `SELECT medicine_id, medicine_name, generic_name, brand_name, indications,
                (SELECT category_name FROM public.medicine_categories c WHERE c.category_id = medicines.category_id) AS category_name
         FROM public.medicines
         WHERE ${IN_STOCK_SOMEWHERE}
         ORDER BY medicine_name ASC, medicine_id ASC`,
      );
      // Also matches what a medicine treats ("headache") and its category ("painkillers").
      const ranked = rankByFuzzy(candidates.rows, searchTerm, (m: any) => [
        m.medicine_name,
        m.generic_name,
        m.brand_name,
        m.category_name,
        ...(m.indications || []),
      ]);
      total = ranked.length;
      pageIds = ranked.slice(offset, offset + limit).map((m: any) => Number(m.medicine_id));
    } else {
      const countResult = await this.databaseService.query(
        `SELECT COUNT(*)::INTEGER AS total FROM public.medicines WHERE ${IN_STOCK_SOMEWHERE}`,
      );
      total = Number(countResult.rows[0]?.total ?? 0);
    }

    if (pageIds !== null && pageIds.length === 0) {
      return {
        success: true,
        message: 'No medicines match your search.',
        data: [],
        pagination: { total, limit, offset, hasMore: false },
      };
    }

    const dataParams: unknown[] = pageIds === null ? [limit, offset] : [pageIds];
    const medicinesResult = await this.databaseService.query(
      `
        SELECT
          medicine_id,
          medicine_name,
          generic_name,
          brand_name,
          strength,
          dosage_form,
          description,
          requires_prescription,
          indications,
          min_age_years,
          max_age_years,
          dosage_notes,
          (SELECT category_name FROM public.medicine_categories c WHERE c.category_id = medicines.category_id) AS category_name,
          -- Added by a verified pharmacy and not yet reviewed by an admin: patients see a note.
          admin_reviewed,
          (SELECT sp.pharmacy_name FROM public.pharmacies sp WHERE sp.pharmacy_id = medicines.source_pharmacy_id) AS added_by_pharmacy,
          CASE WHEN medicine_image_path IS NOT NULL THEN '/medicines/' || medicine_id || '/image?v=' || LEFT(MD5(medicine_image_path), 8) END AS image_url,
          (
            SELECT MIN(COALESCE(ib.selling_price, ib.unit_price))
            FROM public.inventory_batches ib
            JOIN public.pharmacies p ON p.pharmacy_id = ib.pharmacy_id
            WHERE ${STOCK_FILTER}
          ) AS lowest_price,
          (
            SELECT COUNT(DISTINCT ib.pharmacy_id)::INTEGER
            FROM public.inventory_batches ib
            JOIN public.pharmacies p ON p.pharmacy_id = ib.pharmacy_id
            WHERE ${STOCK_FILTER}
          ) AS pharmacy_count
        FROM public.medicines
        WHERE ${IN_STOCK_SOMEWHERE}
        ${pageIds === null
          ? 'ORDER BY medicine_name ASC, medicine_id ASC LIMIT $1 OFFSET $2'
          : 'AND medicine_id = ANY($1::bigint[])'}
      `,
      dataParams,
    );

    // Keep the best matches first when searching.
    if (pageIds !== null) {
      const order = new Map(pageIds.map((id, i) => [id, i]));
      medicinesResult.rows.sort(
        (a: any, b: any) => (order.get(Number(a.medicine_id)) ?? 0) - (order.get(Number(b.medicine_id)) ?? 0),
      );
    }

    return {
      success: true,
      message: 'Medicine catalogue retrieved successfully.',
      data: medicinesResult.rows,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + medicinesResult.rows.length < total,
      },
    };
  }

  /**
   * Retrieve one medicine from the central catalogue.
   */
  async getMedicineDetails(medicineId: number) {
    if (!Number.isSafeInteger(medicineId) || medicineId <= 0) {
      throw new BadRequestException('Invalid medicine ID.');
    }
    return this.cached(`medicine:${medicineId}`, () => this.loadMedicineDetails(medicineId));
  }

  private async loadMedicineDetails(medicineId: number) {
    const result = await this.databaseService.query(
      `
        SELECT
          medicine_id,
          medicine_name,
          generic_name,
          brand_name,
          strength,
          dosage_form,
          description,
          requires_prescription,
          indications,
          min_age_years,
          max_age_years,
          dosage_notes,
          (SELECT category_name FROM public.medicine_categories c WHERE c.category_id = medicines.category_id) AS category_name,
          -- Added by a verified pharmacy and not yet reviewed by an admin: patients see a note.
          admin_reviewed,
          (SELECT sp.pharmacy_name FROM public.pharmacies sp WHERE sp.pharmacy_id = medicines.source_pharmacy_id) AS added_by_pharmacy,
          CASE WHEN medicine_image_path IS NOT NULL THEN '/medicines/' || medicine_id || '/image?v=' || LEFT(MD5(medicine_image_path), 8) END AS image_url
        FROM public.medicines
        WHERE medicine_id = $1
        LIMIT 1
      `,
      [medicineId],
    );

    if (result.rows.length === 0) {
      throw new NotFoundException('Medicine not found.');
    }

    return {
      success: true,
      message: 'Medicine details retrieved successfully.',
      data: result.rows[0],
    };
  }

  /**
   * Compare pharmacies offering a particular medicine.
   */
  /**
   * Medicines named in the text read from a prescription photo (the photo itself stays on the
   * patient's phone or browser). Used to fill in the search box. Works for guests too.
   */
  async matchPrescriptionText(text: string) {
    const cleaned = String(text ?? '').slice(0, 5000);
    if (!cleaned.trim()) {
      return { success: true, message: 'No text to read.', data: { matches: [] } };
    }
    const catalogue = await this.cached('prescription-dictionary', async () => {
      // The global catalogue (what search shows), and whether each is in stock somewhere.
      const res = await this.databaseService.query(
        `SELECT medicine_id, medicine_name, generic_name, brand_name, strength,
                ${IN_STOCK_SOMEWHERE} AS in_stock
         FROM public.medicines
         WHERE pharmacy_id IS NULL OR ${IN_STOCK_SOMEWHERE}`,
      );
      return res.rows as CatalogueEntry[];
    });
    const matches = matchPrescriptionText(cleaned, catalogue);
    return {
      success: true,
      message: matches.length
        ? `Found ${matches.length} medicine${matches.length === 1 ? '' : 's'} on the prescription.`
        : 'No medicines from our catalogue were found on the prescription.',
      data: {
        matches: matches.map((m) => ({
          query: m.query,
          matchedText: m.matchedText,
          strength: m.strength,
          medicineIds: m.medicineIds,
          inStock: m.inStock,
          exact: m.score === 0,
        })),
      },
    };
  }

  async getMedicinePharmacies(medicineId: number) {
    if (!Number.isSafeInteger(medicineId) || medicineId <= 0) {
      throw new BadRequestException('Invalid medicine ID.');
    }
    return this.cached(`medicine-pharmacies:${medicineId}`, () => this.loadMedicinePharmacies(medicineId));
  }

  private async loadMedicinePharmacies(medicineId: number) {
    const medicineResult = await this.databaseService.query(
      `
        SELECT
          medicine_id,
          medicine_name,
          generic_name,
          brand_name,
          strength,
          dosage_form,
          description,
          requires_prescription,
          indications,
          min_age_years,
          max_age_years,
          dosage_notes,
          (SELECT category_name FROM public.medicine_categories c WHERE c.category_id = medicines.category_id) AS category_name,
          -- Added by a verified pharmacy and not yet reviewed by an admin: patients see a note.
          admin_reviewed,
          (SELECT sp.pharmacy_name FROM public.pharmacies sp WHERE sp.pharmacy_id = medicines.source_pharmacy_id) AS added_by_pharmacy,
          CASE WHEN medicine_image_path IS NOT NULL THEN '/medicines/' || medicine_id || '/image?v=' || LEFT(MD5(medicine_image_path), 8) END AS image_url
        FROM public.medicines
        WHERE medicine_id = $1
        LIMIT 1
      `,
      [medicineId],
    );

    if (medicineResult.rows.length === 0) {
      throw new NotFoundException('Medicine not found.');
    }

    const pharmacyResult = await this.databaseService.query(
      `
        SELECT
          p.pharmacy_id,
          p.pharmacy_name,
          p.phone_number,
          p.location_address,
          p.latitude,
          p.longitude,
          (SUM(ib.quantity) - ${RESERVED_FOR_ORDERS('p.pharmacy_id', '$1')})::INTEGER AS available_quantity,
          MIN(COALESCE(ib.selling_price, ib.unit_price)) AS lowest_price,
          MAX(COALESCE(ib.selling_price, ib.unit_price)) AS highest_price
        FROM public.inventory_batches ib
        INNER JOIN public.pharmacies p
          ON p.pharmacy_id = ib.pharmacy_id
        WHERE ib.medicine_id = $1
          AND ib.quantity > 0
          AND ib.status = 'ACTIVE'
          AND (ib.expiry_date IS NULL OR ib.expiry_date >= CURRENT_DATE)
          AND p.is_active = TRUE
          AND p.verification_status = 'APPROVED'
        GROUP BY
          p.pharmacy_id,
          p.pharmacy_name,
          p.phone_number,
          p.location_address,
          p.latitude,
          p.longitude
        HAVING SUM(ib.quantity) - ${RESERVED_FOR_ORDERS('p.pharmacy_id', '$1')} > 0
        ORDER BY lowest_price ASC NULLS LAST, p.pharmacy_id ASC
      `,
      [medicineId],
    );

    return {
      success: true,
      message: 'Pharmacy comparison retrieved successfully.',
      data: {
        medicine: medicineResult.rows[0],
        pharmacies: pharmacyResult.rows,
        pharmacy_count: pharmacyResult.rows.length,
      },
    };
  }

  /**
   * Browse medicines with available stock at one approved pharmacy.
   */
  async getPharmacyMedicines(pharmacyId: number) {
    if (!Number.isSafeInteger(pharmacyId) || pharmacyId <= 0) {
      throw new BadRequestException('Invalid pharmacy ID.');
    }
    return this.cached(`pharmacy-medicines:${pharmacyId}`, () => this.loadPharmacyMedicines(pharmacyId));
  }

  private async loadPharmacyMedicines(pharmacyId: number) {
    const pharmacyResult = await this.databaseService.query(
      `
        SELECT
          pharmacy_id,
<<<<<<< HEAD
=======
          pharmacy_name,
>>>>>>> origin/master
          phone_number,
          location_address,
          latitude,
          longitude
        FROM public.pharmacies
        WHERE pharmacy_id = $1
          AND is_active = TRUE
          AND verification_status = 'APPROVED'
        LIMIT 1
      `,
      [pharmacyId],
    );

    if (pharmacyResult.rows.length === 0) {
      throw new NotFoundException('Approved pharmacy not found.');
    }

    const medicinesResult = await this.databaseService.query(
      `
        SELECT
          m.medicine_id,
          m.medicine_name,
          m.generic_name,
          m.brand_name,
          m.strength,
          m.dosage_form,
          m.description,
          m.requires_prescription,
          SUM(ib.quantity)::INTEGER AS available_quantity,
          MIN(COALESCE(ib.selling_price, ib.unit_price)) AS lowest_price,
          MAX(COALESCE(ib.selling_price, ib.unit_price)) AS highest_price
        FROM public.inventory_batches ib
        INNER JOIN public.medicines m
          ON m.medicine_id = ib.medicine_id
        WHERE ib.pharmacy_id = $1
          AND ib.quantity > 0
          AND ib.status = 'ACTIVE'
          AND (ib.expiry_date IS NULL OR ib.expiry_date >= CURRENT_DATE)
        GROUP BY
          m.medicine_id,
          m.medicine_name,
          m.generic_name,
          m.brand_name,
          m.strength,
          m.dosage_form,
          m.description,
          m.requires_prescription
        ORDER BY m.medicine_name ASC
      `,
      [pharmacyId],
    );

    return {
      success: true,
      message: 'Pharmacy medicines retrieved successfully.',
      data: {
        pharmacy: pharmacyResult.rows[0],
        medicines: medicinesResult.rows,
        medicine_count: medicinesResult.rows.length,
      },
    };
  }

  /**
   * Search medicines and retrieve pharmacies reporting available stock.
   */
  async searchMedicines(name: string) {
    return this.patientsService.searchMedicines(name);
  }

  /**
   * Find nearby approved pharmacies.
   */
  async getNearbyPharmacies(
    latitude: string,
    longitude: string,
    medicineId?: string,
  ) {
    return this.patientsService.getNearbyPharmacies(
      latitude,
      longitude,
      medicineId,
    );
  }

  // =========================================================
  // CART OPERATIONS
  // =========================================================

  /**
   * Add a medicine to the patient's single-pharmacy cart.
   */
  async addCartItem(
    patientIdInput: number,
    input: {
      pharmacyId: number;
      medicineId: number;
      quantity: number;
    },
  ) {
    const patientId = this.validatePositiveInteger(
      patientIdInput,
      'Patient ID',
    );
    const pharmacyId = this.validatePositiveInteger(
      input?.pharmacyId,
      'Pharmacy ID',
    );
    const medicineId = this.validatePositiveInteger(
      input?.medicineId,
      'Medicine ID',
    );
    const quantity = this.validatePositiveInteger(
      input?.quantity,
      'Quantity',
    );

    return this.databaseService.transaction(async (client) => {
      const cart = await this.lockPatientCart(client, patientId);

      if (
        cart.pharmacy_id !== null &&
        Number(cart.pharmacy_id) !== pharmacyId
      ) {
        throw new ConflictException(
          'Your cart already contains medicines from another pharmacy. Remove all current items before choosing a different pharmacy.',
        );
      }

      const stock = await this.getAvailableStock(
        client,
        pharmacyId,
        medicineId,
      );

      if (
        Number(stock.available_quantity) <= 0 ||
        stock.unit_price === null
      ) {
        throw new ConflictException(
          'This medicine is currently unavailable at the selected pharmacy.',
        );
      }

      const existingResult = await client.query(
        `
          SELECT item_id, quantity
          FROM public.marketplace_cart_items
          WHERE cart_id = $1 AND medicine_id = $2
          FOR UPDATE
        `,
        [cart.cart_id, medicineId],
      );

      const existingQuantity = Number(
        existingResult.rows[0]?.quantity ?? 0,
      );
      const newQuantity = existingQuantity + quantity;
      const availableQuantity = Number(stock.available_quantity);

      if (newQuantity > availableQuantity) {
        throw new ConflictException(
          availableQuantity > 0
            ? `Only ${availableQuantity} unit(s) are available to order at this pharmacy right now.`
            : 'This medicine is out of stock at this pharmacy right now.',
        );
      }

      await client.query(
        `
          UPDATE public.marketplace_carts
          SET pharmacy_id = $2, updated_at = NOW()
          WHERE cart_id = $1
        `,
        [cart.cart_id, pharmacyId],
      );

      if (existingResult.rows.length > 0) {
        await client.query(
          `
            UPDATE public.marketplace_cart_items
            SET quantity = $3,
                unit_price = $4,
                updated_at = NOW()
            WHERE cart_id = $1 AND medicine_id = $2
          `,
          [cart.cart_id, medicineId, newQuantity, stock.unit_price],
        );
      } else {
        await client.query(
          `
            INSERT INTO public.marketplace_cart_items
              (cart_id, medicine_id, quantity, unit_price)
            VALUES ($1, $2, $3, $4)
          `,
          [cart.cart_id, medicineId, quantity, stock.unit_price],
        );
      }

      return {
        success: true,
        message: 'Medicine added to cart successfully.',
        data: {
          cart_id: Number(cart.cart_id),
          pharmacy_id: pharmacyId,
          medicine_id: medicineId,
          quantity: newQuantity,
          available_quantity: availableQuantity,
          unit_price: stock.unit_price,
        },
      };
    });
  }

  /**
   * Get the authenticated patient's cart.
   */
  async getCart(patientIdInput: number) {
    const patientId = this.validatePositiveInteger(
      patientIdInput,
      'Patient ID',
    );

    const cartResult = await this.databaseService.query(
      `
        SELECT
          c.cart_id,
          c.patient_id,
          c.pharmacy_id,
          c.created_at,
          c.updated_at,
          p.pharmacy_name,
          p.phone_number AS pharmacy_phone,
          p.location_address AS pharmacy_address
        FROM public.marketplace_carts c
        LEFT JOIN public.pharmacies p
          ON p.pharmacy_id = c.pharmacy_id
        WHERE c.patient_id = $1
        LIMIT 1
      `,
      [patientId],
    );

    if (cartResult.rows.length === 0) {
      return {
        success: true,
        message: 'Your cart is empty.',
        data: {
          cart: null,
          items: [],
          item_count: 0,
          total: 0,
        },
      };
    }

    const cart = cartResult.rows[0];

    const itemsResult = await this.databaseService.query(
      `
        SELECT
          ci.item_id,
          ci.medicine_id,
          ci.quantity,
          ci.unit_price,
          (ci.quantity * ci.unit_price)::NUMERIC(12,2) AS subtotal,
          m.medicine_name,
          m.generic_name,
          m.brand_name,
          m.strength,
          m.dosage_form,
          m.requires_prescription,
          CASE WHEN m.medicine_image_path IS NOT NULL THEN '/medicines/' || m.medicine_id || '/image?v=' || LEFT(MD5(m.medicine_image_path), 8) END AS image_url
        FROM public.marketplace_cart_items ci
        INNER JOIN public.medicines m
          ON m.medicine_id = ci.medicine_id
        WHERE ci.cart_id = $1
        ORDER BY ci.created_at ASC, ci.item_id ASC
      `,
      [cart.cart_id],
    );

    const total = itemsResult.rows.reduce(
      (sum: number, item: any) => sum + Number(item.subtotal),
      0,
    );

    return {
      success: true,
      message: 'Cart retrieved successfully.',
      data: {
        cart,
        items: itemsResult.rows,
        item_count: itemsResult.rows.length,
        total: Number(total.toFixed(2)),
      },
    };
  }

  /**
   * Change the quantity of an item already in the patient's cart.
   */
  async updateCartItem(
    patientIdInput: number,
    itemIdInput: number,
    quantityInput: number,
  ) {
    const patientId = this.validatePositiveInteger(
      patientIdInput,
      'Patient ID',
    );
    const itemId = this.validatePositiveInteger(itemIdInput, 'Item ID');
    const quantity = this.validatePositiveInteger(
      quantityInput,
      'Quantity',
    );

    return this.databaseService.transaction(async (client) => {
      const cart = await this.lockPatientCart(client, patientId);

      if (cart.pharmacy_id === null) {
        throw new NotFoundException('Your cart is empty.');
      }

      const itemResult = await client.query(
        `
          SELECT item_id, medicine_id
          FROM public.marketplace_cart_items
          WHERE item_id = $1 AND cart_id = $2
          FOR UPDATE
        `,
        [itemId, cart.cart_id],
      );

      if (itemResult.rows.length === 0) {
        throw new NotFoundException('Cart item not found.');
      }

      const medicineId = Number(itemResult.rows[0].medicine_id);
      const stock = await this.getAvailableStock(
        client,
        Number(cart.pharmacy_id),
        medicineId,
      );

      const availableQuantity = Number(stock.available_quantity);

      if (
        availableQuantity < quantity ||
        stock.unit_price === null
      ) {
        throw new ConflictException(
          availableQuantity > 0
            ? `Only ${availableQuantity} unit(s) are available to order at this pharmacy right now.`
            : 'This medicine is out of stock at this pharmacy right now.',
        );
      }

      await client.query(
        `
          UPDATE public.marketplace_cart_items
          SET quantity = $2,
              unit_price = $3,
              updated_at = NOW()
          WHERE item_id = $1
        `,
        [itemId, quantity, stock.unit_price],
      );

      return {
        success: true,
        message: 'Cart quantity updated successfully.',
        data: {
          item_id: itemId,
          medicine_id: medicineId,
          quantity,
          unit_price: stock.unit_price,
          available_quantity: availableQuantity,
        },
      };
    });
  }

  /**
   * Remove an item from the patient's cart.
   * When the last item is removed, release the pharmacy selection.
   */
  async removeCartItem(
    patientIdInput: number,
    itemIdInput: number,
  ) {
    const patientId = this.validatePositiveInteger(
      patientIdInput,
      'Patient ID',
    );
    const itemId = this.validatePositiveInteger(itemIdInput, 'Item ID');

    return this.databaseService.transaction(async (client) => {
      const cart = await this.lockPatientCart(client, patientId);

      const deleteResult = await client.query(
        `
          DELETE FROM public.marketplace_cart_items
          WHERE item_id = $1 AND cart_id = $2
          RETURNING item_id, medicine_id
        `,
        [itemId, cart.cart_id],
      );

      if (deleteResult.rows.length === 0) {
        throw new NotFoundException('Cart item not found.');
      }

      const remainingResult = await client.query(
        `
          SELECT COUNT(*)::INTEGER AS item_count
          FROM public.marketplace_cart_items
          WHERE cart_id = $1
        `,
        [cart.cart_id],
      );

      const remainingItems = Number(
        remainingResult.rows[0].item_count,
      );

      if (remainingItems === 0) {
        await client.query(
          `
            UPDATE public.marketplace_carts
            SET pharmacy_id = NULL, updated_at = NOW()
            WHERE cart_id = $1
          `,
          [cart.cart_id],
        );
      } else {
        await client.query(
          `
            UPDATE public.marketplace_carts
            SET updated_at = NOW()
            WHERE cart_id = $1
          `,
          [cart.cart_id],
        );
      }

      return {
        success: true,
        message: 'Medicine removed from cart successfully.',
        data: {
          removed_item: deleteResult.rows[0],
          remaining_item_count: remainingItems,
          pharmacy_selection_cleared: remainingItems === 0,
        },
      };
    });
  }

  // =========================================================
  // PATIENT MARKETPLACE ORDERS
  // =========================================================

  /**
   * A Google sign-up that hasn't finished its profile (date of birth, phone, gender, household
   * role) can't order yet. Other accounts without these (children added by a family manager)
   * are not affected.
   */
  private async assertProfileComplete(patientId: number): Promise<void> {
    const res = await this.databaseService.query(
      `SELECT google_sub IS NOT NULL
              AND (date_of_birth IS NULL OR phone_number IS NULL OR gender IS NULL OR household_role IS NULL)
              AS incomplete
       FROM public.patients WHERE patient_id = $1`,
      [patientId],
    );
    if (res.rows[0]?.incomplete) {
      throw new BadRequestException({
        success: false,
        code: 'PROFILE_INCOMPLETE',
        message: 'Add your date of birth, phone number, gender and household role before ordering.',
      });
    }
  }

  /**
   * Place an order from the patient's single-pharmacy cart.
   *
   * Prices and stock are checked again during checkout.
   * This method does not deduct inventory quantities.
   */
  async createOrder(
    patientIdInput: number,
    input: {
      paymentMethod: PaymentMethod;
      mobileMoneyProvider?: MobileMoneyProvider;
      paymentPhoneNumber?: string;
      prescriptionReference?: string;
      /** A family member the order is for; omitted or the buyer's own ID means the buyer. */
      forPatientId?: number | string | null;
    },
    prescriptionFile?: Express.Multer.File,
    /** Family manager acting for this patient, who is really placing the order. */
    placedByInput?: number,
  ) {
    const patientId = this.validatePositiveInteger(
      patientIdInput,
      'Patient ID',
    );

    // Multipart forms send numbers as strings; an empty value means "for me".
    const forPatientRaw = input?.forPatientId;
    const recipientId =
      forPatientRaw === undefined || forPatientRaw === null || String(forPatientRaw).trim() === ''
        ? patientId
        : this.validatePositiveInteger(forPatientRaw, 'Family member');
    const forFamilyMember = recipientId !== patientId;
    const placedBy =
      placedByInput && Number(placedByInput) !== patientId
        ? this.validatePositiveInteger(placedByInput, 'Acting manager')
        : null;

    if (!input || !input.paymentMethod) {
      throw new BadRequestException('Payment method is required.');
    }

    const paymentMethod = input.paymentMethod;

    if (
      paymentMethod !== 'CASH_ON_COLLECTION' &&
      paymentMethod !== 'MOBILE_MONEY'
    ) {
      throw new BadRequestException('Invalid payment method.');
    }

    let mobileMoneyProvider: MobileMoneyProvider | null = null;
    let paymentPhoneNumber: string | null = null;

    if (paymentMethod === 'MOBILE_MONEY') {
      if (
        input.mobileMoneyProvider !== 'MTN_MOMO' &&
        input.mobileMoneyProvider !== 'AIRTEL_MONEY'
      ) {
        throw new BadRequestException(
          'Select MTN MoMo or Airtel Money for Mobile Money payment.',
        );
      }

      const phone = input.paymentPhoneNumber?.trim();

      if (!phone || phone.length < 9 || phone.length > 20) {
        throw new BadRequestException(
          'A valid Mobile Money phone number is required.',
        );
      }

      mobileMoneyProvider = input.mobileMoneyProvider;
      paymentPhoneNumber = phone;
    } else if (
      input.mobileMoneyProvider ||
      input.paymentPhoneNumber
    ) {
      throw new BadRequestException(
        'Mobile Money provider and phone number should only be supplied for Mobile Money payments.',
      );
    }

    const prescriptionReference = input.prescriptionReference?.trim() || null;
    if (prescriptionReference && prescriptionReference.length > 100) {
      throw new BadRequestException('The prescription number cannot exceed 100 characters.');
    }

    // Accounts created with Google start without date of birth, phone, gender and household
    // role; they are asked for before the first order (age limits need the date of birth).
    await this.assertProfileComplete(patientId);

    // Save the photo first; it is removed again if the order fails.
    const prescriptionImagePath = prescriptionFile
      ? await this.uploadService.savePrescriptionImage(patientId, prescriptionFile)
      : null;

    try {
    return await this.databaseService.transaction(async (client) => {
      const cart = await this.lockPatientCart(client, patientId);

      if (cart.pharmacy_id === null) {
        throw new ConflictException(
          'Your cart is empty. Add medicines before placing an order.',
        );
      }

      const pharmacyId = this.validatePositiveInteger(
        cart.pharmacy_id,
        'Pharmacy ID',
      );

      if (forFamilyMember) {
        await this.assertCanOrderFor(client, patientId, recipientId);
      }

      const pharmacyResult = await client.query(
        `
          SELECT pharmacy_id
          FROM public.pharmacies
          WHERE pharmacy_id = $1
            AND is_active = TRUE
            AND verification_status = 'APPROVED'
          FOR SHARE
        `,
        [pharmacyId],
      );

      if (pharmacyResult.rows.length === 0) {
        throw new ConflictException(
          'The selected pharmacy is no longer active or approved.',
        );
      }

      const cartItemsResult = await client.query(
        `
          SELECT
            ci.item_id,
            ci.medicine_id,
            ci.quantity,
            ci.unit_price,
            m.medicine_name,
            m.requires_prescription,
            m.min_age_years,
            m.max_age_years
          FROM public.marketplace_cart_items ci
          INNER JOIN public.medicines m
            ON m.medicine_id = ci.medicine_id
          WHERE ci.cart_id = $1
          ORDER BY ci.item_id ASC
          FOR UPDATE OF ci
        `,
        [cart.cart_id],
      );

      if (cartItemsResult.rows.length === 0) {
        throw new ConflictException(
          'Your cart is empty. Add medicines before placing an order.',
        );
      }

      const rxNames = cartItemsResult.rows
        .filter((item: any) => item.requires_prescription)
        .map((item: any) => item.medicine_name);
      if (rxNames.length > 0 && !prescriptionReference && !prescriptionImagePath) {
        throw new BadRequestException(
          `A prescription is needed for: ${rxNames.join(', ')}. Add the prescription number or a photo of it.`,
        );
      }

      // Age limits ("not for children under 12"): the patient is whoever the order is for,
      // including a child a family manager is ordering for.
      const ageLimited = cartItemsResult.rows.filter(
        (item: any) => item.min_age_years !== null && item.min_age_years !== undefined
          || item.max_age_years !== null && item.max_age_years !== undefined,
      );
      if (ageLimited.length > 0) {
        const patientRes = await client.query(
          `SELECT full_name, to_char(date_of_birth, 'YYYY-MM-DD') AS dob, age FROM public.patients WHERE patient_id = $1`,
          [recipientId],
        );
        const p = patientRes.rows[0];
        const age = p?.dob ? ageOn(p.dob) : p?.age != null ? Number(p.age) : null;
        const problems = ageLimitProblems(
          age,
          p?.full_name ? String(p.full_name).split(' ')[0] : 'the patient',
          ageLimited.map((item: any) => ({
            name: item.medicine_name,
            minAge: item.min_age_years === null ? null : Number(item.min_age_years),
            maxAge: item.max_age_years === null ? null : Number(item.max_age_years),
          })),
        );
        if (problems.length > 0) {
          throw new BadRequestException(`${problems.join(' ')} Remove it from your cart or ask the pharmacy for an alternative.`);
        }
      }

      if (prescriptionReference) {
        const rxItems = cartItemsResult.rows
          .filter((item: any) => item.requires_prescription)
          .map((item: any) => ({
            medicineId: Number(item.medicine_id),
            medicineName: item.medicine_name,
            quantity: Number(item.quantity),
          }));
        // The prescription must be written for whoever the medicine is for.
        const problems = await this.checkOrderPrescription(
          client, recipientId, prescriptionReference, rxItems, forFamilyMember,
        );
        if (problems.length > 0) {
          throw new BadRequestException(problems.join(' '));
        }
      }

      const orderItems: Array<{
        medicineId: number;
        medicineName: string;
        quantity: number;
        unitPrice: number;
        subtotal: number;
      }> = [];

      let total = 0;

      for (const item of cartItemsResult.rows) {
        const medicineId = this.validatePositiveInteger(
          item.medicine_id,
          'Medicine ID',
        );
        const quantity = this.validatePositiveInteger(
          item.quantity,
          'Quantity',
        );

        const stock = await this.getAvailableStock(
          client,
          pharmacyId,
          medicineId,
        );

        const availableQuantity = Number(stock.available_quantity);

        if (
          stock.unit_price === null ||
          availableQuantity < quantity
        ) {
          throw new ConflictException(
            availableQuantity > 0
              ? `${item.medicine_name}: only ${availableQuantity} unit(s) left to order at this pharmacy. Lower the quantity in your cart.`
              : `${item.medicine_name} is now out of stock at this pharmacy. Remove it from your cart.`,
          );
        }

        const unitPrice = Number(stock.unit_price);

        if (!Number.isFinite(unitPrice) || unitPrice < 0) {
          throw new ConflictException(
            `A valid price is not available for ${item.medicine_name}.`,
          );
        }

        const subtotal = Number(
          (unitPrice * quantity).toFixed(2),
        );

        total += subtotal;

        orderItems.push({
          medicineId,
          medicineName: item.medicine_name,
          quantity,
          unitPrice,
          subtotal,
        });
      }

      total = Number(total.toFixed(2));

      const orderResult = await client.query(
        `
          INSERT INTO public.marketplace_orders (
            patient_id,
            pharmacy_id,
            status,
            payment_method,
            payment_status,
            mobile_money_provider,
            payment_phone_number,
            subtotal,
            total,
            prescription_reference,
            prescription_image_path,
            ordered_for_patient_id,
            placed_by_patient_id
          )
          VALUES (
            $1,
            $2,
            'PENDING',
            $3,
            'PENDING',
            $4,
            $5,
            $6,
            $6,
            $7,
            $8,
            $9,
            $10
          )
          RETURNING
            order_id,
            patient_id,
            ordered_for_patient_id,
            pharmacy_id,
            status,
            payment_method,
            payment_status,
            mobile_money_provider,
            payment_phone_number,
            subtotal,
            total,
            created_at
        `,
        [
          patientId,
          pharmacyId,
          paymentMethod,
          mobileMoneyProvider,
          paymentPhoneNumber,
          total,
          prescriptionReference,
          prescriptionImagePath,
          forFamilyMember ? recipientId : null,
          placedBy,
        ],
      );

      const order = orderResult.rows[0];

      for (const item of orderItems) {
        await client.query(
          `
            INSERT INTO public.marketplace_order_items (
              order_id,
              medicine_id,
              quantity,
              unit_price,
              subtotal
            )
            VALUES ($1, $2, $3, $4, $5)
          `,
          [
            order.order_id,
            item.medicineId,
            item.quantity,
            item.unitPrice,
            item.subtotal,
          ],
        );
      }

      await client.query(
        `
          DELETE FROM public.marketplace_cart_items
          WHERE cart_id = $1
        `,
        [cart.cart_id],
      );

      await client.query(
        `
          UPDATE public.marketplace_carts
          SET pharmacy_id = NULL,
              updated_at = NOW()
          WHERE cart_id = $1
        `,
        [cart.cart_id],
      );

      return {
        success: true,
        message: 'Your order has been placed successfully.',
        data: {
          order,
          items: orderItems,
          item_count: orderItems.length,
          total,
          payment_message:
            paymentMethod === 'CASH_ON_COLLECTION'
              ? 'Payment is due when you collect your order.'
              : 'Mobile Money payment is pending provider confirmation.',
        },
      };
    });
    } catch (error) {
      if (prescriptionImagePath) {
        await this.uploadService.removeStoredFile(prescriptionImagePath, 'prescriptions');
      }
      throw error;
    }
  }

  /**
   * A buyer may order for someone else only when both are in the same family
   * and the buyer manages it (the family head or a spouse).
   */
  private async assertCanOrderFor(client: any, buyerId: number, recipientId: number) {
    const res = await client.query(
      `SELECT buyer.can_manage
       FROM public.family_members buyer
       JOIN public.family_members recipient
         ON recipient.family_id = buyer.family_id
       WHERE buyer.patient_id = $1
         AND recipient.patient_id = $2`,
      [buyerId, recipientId],
    );
    if (res.rows.length === 0) {
      throw new BadRequestException('You can only order for members of your own family.');
    }
    if (!res.rows[0].can_manage) {
      throw new ForbiddenException('Only the family head or a spouse can order for other family members.');
    }
  }

  /**
   * Problems with ordering these prescription-only quantities on this prescription number.
   * A number PharmaTrack doesn't know is accepted: the pharmacy checks it (or the photo).
   * Locks the prescription so two orders can't both claim what is left.
   */
  private async checkOrderPrescription(
    client: any,
    patientId: number,
    reference: string,
    rxItems: Array<{ medicineId: number; medicineName: string; quantity: number }>,
    forFamilyMember = false,
  ): Promise<string[]> {
    const res = await client.query(
      `SELECT prescription_id, patient_id, status
       FROM public.prescriptions
       WHERE LOWER(prescription_reference) = LOWER($1)
       FOR UPDATE`,
      [reference],
    );
    const pr = res.rows[0];
    if (!pr) return [];
    if (Number(pr.patient_id) !== patientId) {
      return [
        forFamilyMember
          ? 'This prescription number was not written for the family member you are ordering for. Check the number, or attach a photo of their prescription instead.'
          : 'This prescription number is not on your account. Check the number, or attach a photo of your prescription instead.',
      ];
    }
    const status = String(pr.status || '').toUpperCase();
    if (status === 'FULFILLED') return ['This prescription has already been fully dispensed.'];
    if (status === 'CANCELLED') return ['This prescription was cancelled.'];
    if (status === 'EXPIRED') return ['This prescription has expired.'];

    const balance = await getPrescriptionBalance(client, Number(pr.prescription_id), { patientId, reference });
    if (balance.length === 0 || rxItems.length === 0) return [];
    return prescriptionQuantityProblems(balance, rxItems);
  }

  /**
   * A patient looks up one of their own prescriptions by its number or SMS code
   * and sees the medicines on it, with where they can be ordered.
   * Another patient's prescription is reported as not found.
   */
  async lookupPrescription(patientIdInput: number, referenceInput: string) {
    const requesterId = this.validatePositiveInteger(patientIdInput, 'Patient ID');
    const reference = (referenceInput ?? '').trim();
    if (!reference) {
      throw new BadRequestException('Enter your prescription number or SMS code.');
    }
    if (reference.length > 100) {
      throw new BadRequestException('Prescription number cannot exceed 100 characters.');
    }

    // Your own prescriptions, plus those of your family members when you manage the family
    // (the family head or a spouse). Anyone else's is reported as not found.
    const prescriptionResult = await this.databaseService.query(
      `SELECT rx.prescription_id, rx.prescription_reference, rx.status, rx.patient_id,
              to_char(rx.issued_date, 'YYYY-MM-DD') AS issued_date,
              owner.full_name AS patient_name
       FROM public.prescriptions rx
       JOIN public.patients owner ON owner.patient_id = rx.patient_id
       WHERE LOWER(rx.prescription_reference) = LOWER($1)
         AND (
           rx.patient_id = $2
           OR EXISTS (
             SELECT 1
             FROM public.family_members manager
             JOIN public.family_members member
               ON member.family_id = manager.family_id
             WHERE manager.patient_id = $2
               AND manager.can_manage = TRUE
               AND member.patient_id = rx.patient_id
           )
         )`,
      [reference, requesterId],
    );
    const prescription = prescriptionResult.rows[0];
    if (!prescription) {
      throw new NotFoundException(
        'No prescription with that number was found on your account or your family\'s. Check the number, or attach a photo of the prescription when you order.',
      );
    }
    // Whose prescription it is: the order must be placed for them.
    const patientId = Number(prescription.patient_id);

    const itemsResult = await this.databaseService.query(
      `SELECT
         medicines.medicine_id,
         medicines.medicine_name,
         medicines.generic_name,
         medicines.brand_name,
         medicines.strength,
         medicines.dosage_form,
         medicines.requires_prescription,
         CASE WHEN medicines.medicine_image_path IS NOT NULL
           THEN '/medicines/' || medicines.medicine_id || '/image?v=' || LEFT(MD5(medicines.medicine_image_path), 8)
         END AS image_url,
         pi.quantity,
         pi.dosage_instructions,
         (
           SELECT MIN(COALESCE(ib.selling_price, ib.unit_price))
           FROM public.inventory_batches ib
           JOIN public.pharmacies p ON p.pharmacy_id = ib.pharmacy_id
           WHERE ${STOCK_FILTER}
         ) AS lowest_price,
         (
           SELECT COUNT(DISTINCT ib.pharmacy_id)::INTEGER
           FROM public.inventory_batches ib
           JOIN public.pharmacies p ON p.pharmacy_id = ib.pharmacy_id
           WHERE ${STOCK_FILTER}
         ) AS pharmacy_count
       FROM public.prescription_items pi
       JOIN public.medicines ON medicines.medicine_id = pi.medicine_id
       WHERE pi.prescription_id = $1
       ORDER BY pi.prescription_item_id ASC`,
      [prescription.prescription_id],
    );

    const balance = await getPrescriptionBalance(this.databaseService, Number(prescription.prescription_id), {
      patientId,
      reference: prescription.prescription_reference,
    });
    const balanceByMedicine = new Map(balance.map((b) => [b.medicineId, b]));

    const status = String(prescription.status || 'ACTIVE').toUpperCase();
    const problem =
      status === 'FULFILLED'
        ? 'This prescription has already been dispensed.'
        : status === 'CANCELLED'
          ? 'This prescription was cancelled.'
          : status === 'EXPIRED'
            ? 'This prescription has expired.'
            : null;

    return {
      success: true,
      message: 'Prescription found.',
      data: {
        prescription: {
          prescription_id: Number(prescription.prescription_id),
          prescription_reference: prescription.prescription_reference,
          status,
          issued_date: prescription.issued_date,
          usable: problem === null,
          problem,
          patient_id: patientId,
          patient_name: prescription.patient_name,
          for_family_member: patientId !== requesterId,
        },
        items: itemsResult.rows.map((row: any) => {
          const b = balanceByMedicine.get(Number(row.medicine_id));
          return {
            ...row,
            medicine_id: Number(row.medicine_id),
            quantity: Number(row.quantity),
            dispensed_quantity: b?.dispensed ?? 0,
            ordered_quantity: b?.reserved ?? 0, // in your open online orders
            remaining_quantity: b?.remaining ?? Number(row.quantity),
            pharmacy_count: Number(row.pharmacy_count || 0),
            in_stock: Number(row.pharmacy_count || 0) > 0,
          };
        }),
      },
    };
  }

  /**
   * Retrieve all orders belonging to the authenticated patient.
   */
  async getPatientOrders(patientIdInput: number) {
    const patientId = this.validatePositiveInteger(
      patientIdInput,
      'Patient ID',
    );

    const result = await this.databaseService.query(
      `
        SELECT
          o.order_id,
          o.pharmacy_id,
          p.pharmacy_name,
          p.phone_number AS pharmacy_phone,
          p.location_address AS pharmacy_address,
          o.status,
          o.payment_method,
          o.payment_status,
          o.mobile_money_provider,
          o.subtotal,
          o.total,
          o.rejection_reason,
          o.ordered_for_patient_id,
          fp.full_name AS ordered_for_name,
          o.created_at,
          o.updated_at,
          COUNT(oi.order_item_id)::INTEGER AS item_count
        FROM public.marketplace_orders o
        LEFT JOIN public.pharmacies p
          ON p.pharmacy_id = o.pharmacy_id
        LEFT JOIN public.patients fp
          ON fp.patient_id = o.ordered_for_patient_id
        LEFT JOIN public.marketplace_order_items oi
          ON oi.order_id = o.order_id
        WHERE o.patient_id = $1
        GROUP BY
          o.order_id,
          o.pharmacy_id,
          p.pharmacy_name,
          p.phone_number,
          p.location_address,
          fp.full_name
        ORDER BY o.created_at DESC, o.order_id DESC
      `,
      [patientId],
    );

    return {
      success: true,
      message: 'Your orders were retrieved successfully.',
      data: result.rows,
      order_count: result.rows.length,
    };
  }

  /**
   * Retrieve one order, ensuring it belongs to the patient.
   */
  async getPatientOrder(
    patientIdInput: number,
    orderIdInput: number,
  ) {
    const patientId = this.validatePositiveInteger(
      patientIdInput,
      'Patient ID',
    );
    const orderId = this.validatePositiveInteger(
      orderIdInput,
      'Order ID',
    );

    const orderResult = await this.databaseService.query(
      `
        SELECT
          o.order_id,
          o.patient_id,
          o.pharmacy_id,
          p.pharmacy_name,
          p.phone_number AS pharmacy_phone,
          p.location_address AS pharmacy_address,
          o.status,
          o.payment_method,
          o.payment_status,
          o.mobile_money_provider,
          o.payment_phone_number,
          o.subtotal,
          o.total,
          o.rejection_reason,
          o.prescription_reference,
          (o.prescription_image_path IS NOT NULL) AS has_prescription_image,
          o.ordered_for_patient_id,
          fp.full_name AS ordered_for_name,
          o.created_at,
          o.updated_at
        FROM public.marketplace_orders o
        LEFT JOIN public.pharmacies p
          ON p.pharmacy_id = o.pharmacy_id
        LEFT JOIN public.patients fp
          ON fp.patient_id = o.ordered_for_patient_id
        WHERE o.order_id = $1
          AND o.patient_id = $2
        LIMIT 1
      `,
      [orderId, patientId],
    );

    if (orderResult.rows.length === 0) {
      throw new NotFoundException('Order not found.');
    }

    const itemsResult = await this.databaseService.query(
      `
        SELECT
          oi.order_item_id,
          oi.medicine_id,
          m.medicine_name,
          m.generic_name,
          m.brand_name,
          m.strength,
          m.dosage_form,
          m.requires_prescription,
          oi.quantity,
          oi.unit_price,
          oi.subtotal
        FROM public.marketplace_order_items oi
        INNER JOIN public.medicines m
          ON m.medicine_id = oi.medicine_id
        WHERE oi.order_id = $1
        ORDER BY oi.order_item_id ASC
      `,
      [orderId],
    );

    return {
      success: true,
      message: 'Order details retrieved successfully.',
      data: {
        order: orderResult.rows[0],
        items: itemsResult.rows,
        item_count: itemsResult.rows.length,
      },
    };
  }

  /**
   * A patient may cancel an order while it is still pending.
   * Accepted or fulfilled orders cannot be cancelled through this route.
   */
  async cancelPatientOrder(
    patientIdInput: number,
    orderIdInput: number,
  ) {
    const patientId = this.validatePositiveInteger(
      patientIdInput,
      'Patient ID',
    );
    const orderId = this.validatePositiveInteger(
      orderIdInput,
      'Order ID',
    );

    return this.databaseService.transaction(async (client) => {
      const orderResult = await client.query(
        `
          SELECT
            order_id,
            status,
            payment_status
          FROM public.marketplace_orders
          WHERE order_id = $1
            AND patient_id = $2
          FOR UPDATE
        `,
        [orderId, patientId],
      );

      if (orderResult.rows.length === 0) {
        throw new NotFoundException('Order not found.');
      }

      const order = orderResult.rows[0];

      if (order.status !== 'PENDING') {
        throw new ConflictException(
          'Only pending orders can be cancelled by the patient.',
        );
      }

      if (order.payment_status === 'PAID') {
        throw new ConflictException(
          'This order has already been paid. Contact the pharmacy to request cancellation or a refund.',
        );
      }

      const updateResult = await client.query(
        `
          UPDATE public.marketplace_orders
          SET status = 'CANCELLED',
              updated_at = NOW()
          WHERE order_id = $1
            AND patient_id = $2
            AND status = 'PENDING'
          RETURNING
            order_id,
            status,
            payment_method,
            payment_status,
            updated_at
        `,
        [orderId, patientId],
      );

      if (updateResult.rows.length === 0) {
        throw new ConflictException(
          'The order could not be cancelled because its status has changed.',
        );
      }

      return {
        success: true,
        message: 'Your order has been cancelled successfully.',
        data: updateResult.rows[0],
      };
    });
  }
}
