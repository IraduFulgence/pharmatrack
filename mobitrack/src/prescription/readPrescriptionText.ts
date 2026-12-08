import TextRecognition from '@react-native-ml-kit/text-recognition';

// Reads the printed text on a prescription photo, on the phone (Google ML Kit): no API key,
// works offline, and the photo is not sent anywhere for this. Handwriting is read poorly.
// Needs a development build; in Expo Go the native module is missing and this returns null.

export interface PrescriptionText {
  /** All the text, lines separated by newlines. */
  text: string;
  /** The text line by line, top to bottom as ML Kit groups it. */
  lines: string[];
  /** How long reading took, in milliseconds. */
  ms: number;
}

export async function readPrescriptionText(imageUri: string): Promise<PrescriptionText | null> {
  const started = Date.now();
  try {
    const result = await TextRecognition.recognize(imageUri);
    const lines = result.blocks.flatMap((block) => block.lines.map((line) => line.text.trim())).filter(Boolean);
    return { text: result.text.trim(), lines, ms: Date.now() - started };
  } catch (err: any) {
    if (__DEV__) console.warn('[prescription OCR] could not read the photo:', err?.message || err);
    return null;
  }
}

/** For development: prints what was read from the photo to the Metro console. */
export async function logPrescriptionText(imageUri: string): Promise<void> {
  const read = await readPrescriptionText(imageUri);
  if (!__DEV__) return; // prescription text is health data: keep it out of release logs
  if (!read) return;
  if (!read.text) {
    console.log(`[prescription OCR] no text found (${read.ms} ms)`);
    return;
  }
  console.log(`[prescription OCR] ${read.lines.length} lines in ${read.ms} ms:\n${read.text}`);
}
