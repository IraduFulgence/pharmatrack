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

export const publicCatalogueService = {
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
