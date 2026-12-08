import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { PrescriptionMatch, publicCatalogueService } from '@/src/api/public/publicCatalogueService';
import { readPrescriptionText } from './readPrescriptionText';
import { pendingPrescriptionPhoto, rememberCameraPurpose } from './pendingPhoto';

export type ScanStatus = 'idle' | 'reading' | 'matching';

/**
 * Photograph a prescription (or pick one from the gallery), read it on the phone, find the
 * medicines on it, and put the first one in the search box. The others become chips.
 * Works the same for guests and signed-in patients.
 */
export function usePrescriptionScan(onQuery: (query: string) => void) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<ScanStatus>('idle');
  const [matches, setMatches] = useState<PrescriptionMatch[]>([]);
  const onQueryRef = useRef(onQuery);
  onQueryRef.current = onQuery;

  const process = useCallback(async (asset: ImagePicker.ImagePickerAsset) => {
    setStatus('reading');
    try {
      const read = await readPrescriptionText(asset.uri);
      if (!read) {
        Alert.alert(
          t('rxScan.unavailableTitle', 'Could not read the photo'),
          t('rxScan.unavailableBody', 'Reading prescriptions needs the latest version of the app. Type the medicine name instead.'),
        );
        return;
      }
      if (__DEV__) console.log(`[prescription OCR] ${read.lines.length} lines in ${read.ms} ms:\n${read.text}`);
      if (!read.text) {
        Alert.alert(
          t('rxScan.noTextTitle', 'No text found'),
          t('rxScan.noTextBody', 'Take the photo in good light, with the whole prescription flat and in focus.'),
        );
        return;
      }

      setStatus('matching');
      const res = await publicCatalogueService.matchPrescription(read.text);
      const found = res.data?.matches || [];
      setMatches(found);
      if (found.length === 0) {
        Alert.alert(
          t('rxScan.noneTitle', 'No medicines recognised'),
          t('rxScan.noneBody', "We couldn't match the prescription to medicines we know. Type the medicine name instead; handwritten prescriptions are hard to read."),
        );
        return;
      }
      onQueryRef.current(found[0].query);
    } catch (err: any) {
      Alert.alert(t('rxScan.failedTitle', 'Could not read the prescription'), err?.message || '');
    } finally {
      setStatus('idle');
    }
  }, [t]);

  const pick = useCallback(async (source: 'camera' | 'library') => {
    const permission = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permission.status !== 'granted') {
      Alert.alert(
        t('cart.permissionTitle', 'Permission needed'),
        source === 'camera'
          ? t('cart.cameraPermission', 'Allow camera access to photograph your prescription.')
          : t('cart.libraryPermission', 'Allow photo access to choose your prescription.'),
      );
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 };
    if (source === 'camera') await rememberCameraPurpose('search');
    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled && result.assets?.[0]) await process(result.assets[0]);
  }, [process, t]);

  /** Ask camera or gallery, then scan. */
  const scan = useCallback(() => {
    if (status !== 'idle') return;
    Alert.alert(
      t('rxScan.title', 'Scan a prescription'),
      t('rxScan.body', "We'll read the medicine names and search for them. The photo stays on your phone."),
      [
        { text: t('rxScan.camera', 'Take a photo'), onPress: () => pick('camera') },
        { text: t('rxScan.gallery', 'Choose from gallery'), onPress: () => pick('library') },
        { text: t('common.cancel', 'Cancel'), style: 'cancel' },
      ],
    );
  }, [pick, status, t]);

  // A photo taken just before Android restarted the app.
  useEffect(() => {
    pendingPrescriptionPhoto.take('search').then((asset) => { if (asset) process(asset); });
  }, [process]);

  return { scan, status, busy: status !== 'idle', matches, clear: () => setMatches([]) };
}
