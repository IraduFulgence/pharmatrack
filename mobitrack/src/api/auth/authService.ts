import { ApiRequest } from "../config";
import * as SecureStore from 'expo-secure-store';

export type HouseholdRole = 'FAMILY_HEAD' | 'SPOUSE' | 'OTHER_ADULT';

export interface PatientRegisterData{
 fullName: string;
  dateOfBirth: string;
  phoneNumber: string;
  gender: 'Male' | 'Female' | 'Other';
  householdRole: HouseholdRole;
  email?: string;
  password?: string;
}

export interface LoginResponse {
    success:boolean;
    message: string;
    data:{
        token: string;
        user:{
            id: number;
            fullName: string;
            email: string;
            phoneNumber: string;
            role: 'PATIENT' | 'PHARMACY' | 'ADMIN' |'PHARMACIST';
            /** False for an account created with Google until date of birth etc. are added. */
            profileComplete?: boolean;
        };
        redirectTo: string;
    };
}

/** What POST /auth/google answers: a session, or "enter your password to connect Google". */
export interface GoogleSignInResponse {
    success: boolean;
    message: string;
    data: LoginResponse['data'] & { linkRequired?: boolean; linkToken?: string; email?: string };
}

export interface CompleteProfileData {
  dateOfBirth: string;
  phoneNumber: string;
  gender: 'Male' | 'Female' | 'Other';
  householdRole: HouseholdRole;
  nationalId?: string;
}

const saveSession = async (data: LoginResponse['data']) => {
  await SecureStore.setItemAsync('token', data.token);
  await SecureStore.setItemAsync('user', JSON.stringify(data.user));
  // Start the 5-minute inactivity timer fresh for this session.
  await SecureStore.setItemAsync('lastActivityAt', String(Date.now()));
};



export const AuthService = {
    registerPatient: async (patientData: PatientRegisterData) => {
        return ApiRequest('/auth/register/patient',{
            method:'POST',
            body: JSON.stringify(patientData),
        });
    },
    // login function
    login: async (identifier:string, password:string):Promise<LoginResponse> => {
    const response = await ApiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    if (response.data?.token) await saveSession(response.data);

    return response;
  },

  /** Patient sign-in with a Google ID token. Saves the session unless a password is needed first. */
  googleSignIn: async (idToken: string): Promise<GoogleSignInResponse> => {
    const response = await ApiRequest('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });
    if (response.data?.token) await saveSession(response.data);
    return response;
  },

  /** Connect Google to an existing account with that account's password, then sign in. */
  googleLink: async (linkToken: string, password: string): Promise<LoginResponse> => {
    const response = await ApiRequest('/auth/google/link', {
      method: 'POST',
      body: JSON.stringify({ linkToken, password }),
    });
    if (response.data?.token) await saveSession(response.data);
    return response;
  },

  /** Date of birth, phone, gender and household role for an account created with Google. */
  completeProfile: async (details: CompleteProfileData) => {
    const response = await ApiRequest('/auth/complete-profile', {
      method: 'POST',
      body: JSON.stringify(details),
    });
    const userString = await SecureStore.getItemAsync('user');
    if (userString) {
      const user = JSON.parse(userString);
      await SecureStore.setItemAsync('user', JSON.stringify({ ...user, phoneNumber: details.phoneNumber, profileComplete: true }));
    }
    return response;
  },

   // Helper to get the current user from storage
  getUser: async () => {
    const userString = await SecureStore.getItemAsync('user');
    return userString ? JSON.parse(userString) : null;
  },

  getProfile: async () => {
    return ApiRequest('/auth/profile', { method: 'GET' });
  },

  // Helper to log out
  logout: async () => {
    await SecureStore.deleteItemAsync('token');
    await SecureStore.deleteItemAsync('user');
    // Also forget any "acting for a family member" session.
    await SecureStore.deleteItemAsync('ownerToken');
    await SecureStore.deleteItemAsync('ownerUser');
    await SecureStore.deleteItemAsync('actingFor');
  }
};