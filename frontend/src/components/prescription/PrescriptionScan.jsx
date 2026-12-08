import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, FileText, Loader2, X } from 'lucide-react';
import { publicCatalogueService } from '../../services/publicCatalogueService';

const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Reads the text on a prescription photo in the browser (Tesseract.js, loaded only when
 * someone scans). The photo is not uploaded; only the text is sent to find medicine names.
 */
const readImageText = async (file, onProgress) => {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') onProgress?.(m.progress);
    },
  });
  try {
    const { data } = await worker.recognize(file);
    return (data?.text || '').trim();
  } finally {
    await worker.terminate();
  }
};

/**
 * Scan a prescription: read it, find the medicines on it, and put the first one in the search.
 * Works the same for guests and signed-in patients.
 */
export const usePrescriptionScan = (onQuery) => {
  const { t } = useTranslation();
  const [status, setStatus] = useState('idle'); // idle | reading | matching
  const [progress, setProgress] = useState(0);
  const [matches, setMatches] = useState([]);
  const [message, setMessage] = useState('');
  const onQueryRef = useRef(onQuery);
  onQueryRef.current = onQuery;

  const scanFile = useCallback(async (file) => {
    if (!file) return;
    setMessage('');
    if (!file.type?.startsWith('image/')) {
      setMessage(t('rxScan.notImage', 'Choose a photo of the prescription.'));
      return;
    }
    if (file.size > MAX_BYTES) {
      setMessage(t('rxScan.tooBig', 'Choose a photo under 10 MB.'));
      return;
    }
    setStatus('reading');
    setProgress(0);
    try {
      const text = await readImageText(file, setProgress);
      if (import.meta.env.DEV) console.log('[prescription OCR]\n' + text);
      if (!text) {
        setMessage(t('rxScan.noTextBody', 'Take the photo in good light, with the whole prescription flat and in focus.'));
        return;
      }
      setStatus('matching');
      const res = await publicCatalogueService.matchPrescription(text);
      const found = res.data?.matches || [];
      setMatches(found);
      if (found.length === 0) {
        setMessage(t('rxScan.noneBody', "We couldn't match the prescription to medicines we know. Type the medicine name instead; handwritten prescriptions are hard to read."));
        return;
      }
      onQueryRef.current(found[0].query);
    } catch (err) {
      setMessage(err?.message || t('rxScan.failedTitle', 'Could not read the prescription'));
    } finally {
      setStatus('idle');
    }
  }, [t]);

  return {
    scanFile,
    status,
    busy: status !== 'idle',
    progress,
    matches,
    message,
    clear: () => { setMatches([]); setMessage(''); },
  };
};

/** Button next to a search box: opens the camera on phones, a file picker on computers. */
export const ScanPrescriptionButton = ({ scan, compact = false }) => {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={scan.busy}
        title={t('rxScan.title', 'Scan a prescription')}
        aria-label={t('rxScan.title', 'Scan a prescription')}
        className="shrink-0 flex items-center justify-center gap-2 px-3 py-3 rounded-xl border border-[#007a55]/40 bg-[#e6f4ef] text-[#007a55] dark:bg-[#007a55]/15 dark:text-[#34d399] text-sm font-semibold hover:bg-[#d5eee4] disabled:opacity-60"
      >
        {scan.busy ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} />}
        {!compact && <span className="hidden sm:inline">{t('rxScan.button', 'Scan prescription')}</span>}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // allow the same photo again
          scan.scanFile(file);
        }}
      />
    </>
  );
};

/** Progress, messages and "On your prescription:" chips; clicking a chip searches for it. */
export const PrescriptionMatchChips = ({ scan, current, onChoose }) => {
  const { t } = useTranslation();
  if (scan.status === 'reading' || scan.status === 'matching') {
    return (
      <p className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300" role="status">
        <Loader2 size={16} className="animate-spin text-[#007a55]" />
        {scan.status === 'reading'
          ? t('rxScan.readingProgress', 'Reading the prescription… {{percent}}%', { percent: Math.round(scan.progress * 100) })
          : t('rxScan.matching', 'Finding the medicines…')}
      </p>
    );
  }
  if (scan.matches.length === 0) {
    return scan.message ? <p className="text-sm text-amber-700 dark:text-amber-300" role="alert">{scan.message}</p> : null;
  }
  return (
    <div className="rounded-xl bg-[#e6f4ef] dark:bg-[#007a55]/10 p-3 space-y-2">
      <div className="flex items-center gap-2 text-sm font-semibold text-[#0B5D43] dark:text-[#34d399]">
        <FileText size={16} />
        <span className="flex-grow">{t('rxScan.found', 'On your prescription:')}</span>
        <button type="button" onClick={scan.clear} className="text-gray-500 hover:text-gray-700" aria-label={t('rxScan.clear', 'Clear prescription results')}>
          <X size={16} />
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {scan.matches.map((m) => {
          const active = (current || '').trim().toLowerCase() === m.query.toLowerCase();
          return (
            <button
              key={m.query}
              type="button"
              onClick={() => onChoose(m.query)}
              aria-pressed={active}
              className={`px-3 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
                active
                  ? 'bg-[#007a55] border-[#007a55] text-white'
                  : m.inStock
                    ? 'bg-white dark:bg-gray-900 border-[#007a55]/30 text-[#0B5D43] dark:text-[#34d399] hover:border-[#007a55]'
                    : 'bg-white dark:bg-gray-900 border-dashed border-gray-300 text-gray-500'
              }`}
            >
              {m.query}{m.strength ? ` ${m.strength}` : ''}
              {!m.inStock && <span className="ml-1 text-[11px] font-normal">({t('rxScan.notInStock', 'not in stock')})</span>}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-gray-500">{t('rxScan.privacy', 'The photo stays on your device; only the text is used to find medicines.')}</p>
    </div>
  );
};
