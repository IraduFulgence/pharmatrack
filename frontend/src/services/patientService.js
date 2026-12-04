import { ApiRequest } from './auth';

// Patient side of PharmaTrack on the web: the same endpoints the mobile app uses.
// Browse in-stock medicines, a one-pharmacy cart, and orders collected at the pharmacy.

export const patientService = {
  /** Medicines that at least one approved pharmacy has in stock. Typo tolerant ("paractmol"). */
  getMedicines: (q = '', limit = 24, offset = 0) => {
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    if (q.trim()) params.set('q', q.trim());
    return ApiRequest(`/marketplace/medicines?${params.toString()}`, { method: 'GET' });
  },

  /** One medicine plus the pharmacies that have it, cheapest first. */
  getMedicinePharmacies: (medicineId) =>
    ApiRequest(`/marketplace/medicines/${medicineId}/pharmacies`, { method: 'GET' }),

  getCart: () => ApiRequest('/marketplace/cart', { method: 'GET' }),

  addToCart: (pharmacyId, medicineId, quantity) =>
    ApiRequest('/marketplace/cart/items', {
      method: 'POST',
      body: JSON.stringify({ pharmacyId, medicineId, quantity }),
    }),

  updateCartItem: (itemId, quantity) =>
    ApiRequest(`/marketplace/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),

  removeCartItem: (itemId) => ApiRequest(`/marketplace/cart/items/${itemId}`, { method: 'DELETE' }),

  /**
   * Places the order. Sends multipart form data when a prescription photo (a File) is attached,
   * JSON otherwise.
   */
  placeOrder: ({ prescriptionImage, ...fields }) => {
    if (!prescriptionImage) {
      return ApiRequest('/marketplace/orders', { method: 'POST', body: JSON.stringify(fields) });
    }
    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') form.append(key, String(value));
    });
    form.append('prescription', prescriptionImage);
    return ApiRequest('/marketplace/orders', { method: 'POST', body: form });
  },

  getOrders: () => ApiRequest('/marketplace/orders', { method: 'GET' }),

  getOrder: (orderId) => ApiRequest(`/marketplace/orders/${orderId}`, { method: 'GET' }),

  cancelOrder: (orderId) => ApiRequest(`/marketplace/orders/${orderId}/cancel`, { method: 'PATCH' }),

  /** The patient's family (used at checkout to order for a family member). */
  getFamily: () => ApiRequest('/family', { method: 'GET' }),
};
