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

  /** One of your prescriptions (or a family member's), by number or SMS code, with what is left to order. */
  lookupPrescription: (reference) =>
    ApiRequest(`/marketplace/prescriptions/lookup?reference=${encodeURIComponent(reference.trim())}`, { method: 'GET' }),

  // ---- Family ----
  getFamily: () => ApiRequest('/family', { method: 'GET' }),
  createFamily: (familyName) =>
    ApiRequest('/family', { method: 'POST', body: JSON.stringify(familyName ? { familyName } : {}) }),
  addDependent: (input) => ApiRequest('/family/members', { method: 'POST', body: JSON.stringify(input) }),
  updateMember: (patientId, changes) =>
    ApiRequest(`/family/members/${patientId}`, { method: 'PATCH', body: JSON.stringify(changes) }),
  /** Remove a member, or leave the family when patientId is your own. */
  removeMember: (patientId) => ApiRequest(`/family/members/${patientId}`, { method: 'DELETE' }),
  invite: (identifier, relationship) =>
    ApiRequest('/family/invitations', { method: 'POST', body: JSON.stringify({ identifier, relationship }) }),
  cancelInvitation: (invitationId) => ApiRequest(`/family/invitations/${invitationId}`, { method: 'DELETE' }),
  respondToInvitation: (invitationId, accept) =>
    ApiRequest(`/family/invitations/${invitationId}/${accept ? 'accept' : 'decline'}`, { method: 'POST' }),
  actAs: (patientId) => ApiRequest(`/family/members/${patientId}/act`, { method: 'POST' }),

  // ---- Pharmacies, directions and messages ----
  /** The 20 nearest approved pharmacies, with distance_km. */
  getNearbyPharmacies: (latitude, longitude) =>
    ApiRequest(`/patients/pharmacies/nearby?latitude=${latitude}&longitude=${longitude}`, { method: 'GET' }),
  /** One pharmacy and the medicines it has in stock. */
  getPharmacyMedicines: (pharmacyId) =>
    ApiRequest(`/marketplace/pharmacies/${pharmacyId}/medicines`, { method: 'GET' }),
  /** Road route (OpenStreetMap data, via our backend) with turn-by-turn steps. */
  getRoute: (from, to, mode = 'driving') =>
    ApiRequest(
      `/directions?fromLat=${from.latitude}&fromLng=${from.longitude}&toLat=${to.latitude}&toLng=${to.longitude}&mode=${mode}`,
      { method: 'GET' },
    ),
  /** Opens (or reuses) your conversation with a pharmacy. */
  startChat: (pharmacyId) =>
    ApiRequest('/patients/chats', { method: 'POST', body: JSON.stringify({ pharmacyId }) }),
  getChats: () => ApiRequest('/patients/chats', { method: 'GET' }),
  getChatMessages: (chatId) => ApiRequest(`/patients/chats/${chatId}/messages`, { method: 'GET' }),
  sendChatMessage: (chatId, message) =>
    ApiRequest(`/patients/chats/${chatId}/messages`, { method: 'POST', body: JSON.stringify({ message }) }),

  // ---- Profile ----
  /** Full details (date of birth, national ID, household role). */
  getProfile: () => ApiRequest('/auth/profile', { method: 'GET' }),
  /** Change email, phone or password (password needs currentPassword). */
  updateProfile: (changes) => ApiRequest('/profile', { method: 'PATCH', body: JSON.stringify(changes) }),
  /** First-time details for an account created with Google (date of birth, phone, gender, household role). */
  completeProfile: (details) => ApiRequest('/auth/complete-profile', { method: 'POST', body: JSON.stringify(details) }),

};
