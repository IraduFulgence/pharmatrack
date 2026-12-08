import { ApiRequest } from './auth';

// Browsing for visitors without an account. Only counts and prices: which pharmacies have a
// medicine, and where they are, need an account.
export const publicCatalogueService = {
  search: (q = '', limit = 24, offset = 0) => {
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    if (q.trim()) params.set('q', q.trim());
    return ApiRequest(`/public/medicines?${params.toString()}`, { method: 'GET' });
  },

  /**
   * Medicines named in text read from a prescription photo (the photo stays in the browser).
   * { matches: [{ query, matchedText, strength, medicineIds, inStock, exact }] }
   */
  matchPrescription: (text) => ApiRequest('/public/prescription-text', {
    method: 'POST',
    body: JSON.stringify({ text }),
  }),

  /** { medicine, availability: { in_stock, pharmacy_count, lowest_price, highest_price } } */
  getMedicine: (medicineId) => ApiRequest(`/public/medicines/${medicineId}`, { method: 'GET' }),
};
