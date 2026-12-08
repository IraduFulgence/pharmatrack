import { ApiRequest } from '../config';
import type { CatalogueMedicine } from '../marketplace/marketplaceService';

// Browsing without an account. Only counts and prices: which pharmacies have a medicine, and
// where they are, need an account.

export interface Availability {
  in_stock: boolean;
  pharmacy_count: number;
  lowest_price: number | null;
  highest_price: number | null;
}

/** A medicine found on a prescription photo: what to search for. */
export interface PrescriptionMatch {
  query: string;
  /** The words on the prescription that matched, as read. */
  matchedText: string;
  /** Strength written next to it, e.g. "500mg". */
  strength: string | null;
  medicineIds: number[];
  inStock: boolean;
  exact: boolean;
}

export const publicCatalogueService = {
  /** Medicines named in the text read from a prescription photo (only the text is sent). */
  matchPrescription: async (text: string): Promise<{ message: string; data: { matches: PrescriptionMatch[] } }> =>
    ApiRequest('/public/prescription-text', { method: 'POST', body: JSON.stringify({ text }) }),

  search: async (
    q = '',
    limit = 40,
    offset = 0,
  ): Promise<{ data: CatalogueMedicine[]; pagination?: { total: number } }> => {
    const query = [`limit=${limit}`, `offset=${offset}`, q.trim() ? `q=${encodeURIComponent(q.trim())}` : '']
      .filter(Boolean)
      .join('&');
    return ApiRequest(`/public/medicines?${query}`, { method: 'GET' });
  },

  getMedicine: async (
    medicineId: number | string,
  ): Promise<{ data: { medicine: CatalogueMedicine; availability: Availability } }> =>
    ApiRequest(`/public/medicines/${medicineId}`, { method: 'GET' }),
};
