import { ApiRequest } from "../config";
/**
 * A pharmacy as the nearby search returns it (database column names). The camelCase fields
 * are kept optional for older responses that used them.
 */
export interface Pharmacy {
  pharmacy_id: number;
  pharmacy_name?: string;
  phone_number?: string;
  email?: string | null;
  location_address?: string | null;
  latitude: number | string;
  longitude: number | string;
  distance_km?: number | string;
  verification_status?: string;
  id?: number;
  pharmacyName?: string;
  phoneNumber?: string;
  locationAddress?: string;
  verificationStatus?: string;
}

/** GET /patients/pharmacies/nearby: the list is at the top level. */
export interface NearbyPharmacyResponse {
  success: boolean;
  message: string;
  count?: number;
  pharmacies: Pharmacy[];
  /** Older shape, kept for safety. */
  data?: { pharmacies?: Pharmacy[] };
}


export const pharmacyService = {
  
  getNearbyPharmacies: async (latitude: number, longitude: number): Promise<NearbyPharmacyResponse> => {
    return ApiRequest(
      `/patients/pharmacies/nearby?latitude=${latitude}&longitude=${longitude}`,
      { method: 'GET' }
    );
  },

  searchMedicine: async (name: string) => {
    return ApiRequest(`/patients/medicines/search?name=${encodeURIComponent(name)}`, {
      method: 'GET',
    });
  },


  

};