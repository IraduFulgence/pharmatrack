import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';

// On Android, opening the camera can make the system close PharmaTrack to free memory. When
// the patient taps OK, the app starts again from the beginning and the photo would be lost.
// expo-image-picker keeps it for us: we pick it up once at start-up and hand it to the screen
// that opened the camera (remembered just before opening it).

/** Which screen took the photo: the cart (attach it) or a search screen (read medicine names). */
export type PhotoPurpose = 'cart' | 'search';

const PURPOSE_KEY = 'cameraPhotoPurpose';

let pending: { asset: ImagePicker.ImagePickerAsset; purpose: PhotoPurpose } | null = null;
let recovery: Promise<void> | null = null;

/** Call right before opening the camera, so a restart knows where the photo belongs. */
export async function rememberCameraPurpose(purpose: PhotoPurpose): Promise<void> {
  try {
    await SecureStore.setItemAsync(PURPOSE_KEY, purpose);
  } catch { /* falls back to the cart */ }
}

/** Call once when the app starts. Safe on every platform (iOS and web have nothing pending). */
export function recoverPendingCameraPhoto(): Promise<void> {
  if (Platform.OS !== 'android') return Promise.resolve();
  if (!recovery) {
    recovery = (async () => {
      try {
        const results = await ImagePicker.getPendingResultAsync();
        const ok = results.find((r) => 'canceled' in r && !r.canceled && r.assets?.[0]);
        if (ok && 'assets' in ok && ok.assets?.[0]) {
          const saved = await SecureStore.getItemAsync(PURPOSE_KEY).catch(() => null);
          pending = { asset: ok.assets[0], purpose: saved === 'search' ? 'search' : 'cart' };
        }
      } catch { /* nothing to recover */ }
      SecureStore.deleteItemAsync(PURPOSE_KEY).catch(() => {});
    })();
  }
  return recovery;
}

export const pendingPrescriptionPhoto = {
  /** The screen the recovered photo belongs to, or null when there is none. */
  purpose: (): PhotoPurpose | null => pending?.purpose ?? null,
  /** The recovered photo for this screen (then forgotten), or null. Waits for the start-up check. */
  take: async (purpose: PhotoPurpose): Promise<ImagePicker.ImagePickerAsset | null> => {
    await recoverPendingCameraPhoto();
    if (!pending || pending.purpose !== purpose) return null;
    const { asset } = pending;
    pending = null;
    return asset;
  },
};
