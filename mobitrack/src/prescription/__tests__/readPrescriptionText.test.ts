import { logPrescriptionText, readPrescriptionText } from '../readPrescriptionText';

const mockRecognize = jest.fn();
// ML Kit is a native module: stand in for it (virtual, so the test runs before it's installed).
jest.mock('@react-native-ml-kit/text-recognition', () => ({ __esModule: true, default: { recognize: (uri: string) => mockRecognize(uri) } }), { virtual: true });

const mlKitResult = {
  text: 'Dr. Mukamana Clinic\nRx: Amoxicillin 500mg\n1 tab x 3 / day, 7 days\n',
  blocks: [
    { text: 'Dr. Mukamana Clinic', lines: [{ text: 'Dr. Mukamana Clinic' }] },
    { text: 'Rx: Amoxicillin 500mg\n1 tab x 3 / day, 7 days', lines: [{ text: 'Rx: Amoxicillin 500mg' }, { text: ' 1 tab x 3 / day, 7 days ' }] },
  ],
};

describe('readPrescriptionText', () => {
  beforeEach(() => mockRecognize.mockReset());

  it('returns the text and its lines', async () => {
    mockRecognize.mockResolvedValue(mlKitResult);
    const read = await readPrescriptionText('file:///rx.jpg');
    expect(mockRecognize).toHaveBeenCalledWith('file:///rx.jpg');
    expect(read?.text).toBe('Dr. Mukamana Clinic\nRx: Amoxicillin 500mg\n1 tab x 3 / day, 7 days');
    expect(read?.lines).toEqual(['Dr. Mukamana Clinic', 'Rx: Amoxicillin 500mg', '1 tab x 3 / day, 7 days']);
  });

  it('returns null instead of throwing when ML Kit is unavailable (Expo Go)', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockRecognize.mockRejectedValue(new Error('native module not linked'));
    await expect(readPrescriptionText('file:///rx.jpg')).resolves.toBeNull();
    warn.mockRestore();
  });

  it('logs the text to the console', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    mockRecognize.mockResolvedValue(mlKitResult);
    await logPrescriptionText('file:///rx.jpg');
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Rx: Amoxicillin 500mg'));
    log.mockRestore();
  });

  it('says so when the photo has no text', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    mockRecognize.mockResolvedValue({ text: '', blocks: [] });
    await logPrescriptionText('file:///blank.jpg');
    expect(log).toHaveBeenCalledWith(expect.stringContaining('no text found'));
    log.mockRestore();
  });
});
