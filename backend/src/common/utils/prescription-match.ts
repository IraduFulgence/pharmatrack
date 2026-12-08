// Finds catalogue medicines in the text read from a prescription photo (OCR).
// OCR text is noisy: "Amoxici11in", "Paracetam0l", split or joined words, doctor's names and
// instructions around the medicine names. We look for each catalogue name in the text, word by
// word, allowing a few character mistakes, and report what was found in reading order.

import { editDistance, normalizeSearchText } from './fuzzy-match.js';

export interface CatalogueEntry {
  medicine_id: number | string;
  medicine_name: string;
  generic_name?: string | null;
  brand_name?: string | null;
  strength?: string | null;
  in_stock?: boolean | null;
}

export interface PrescriptionMatch {
  /** What to search for, as written in our catalogue (e.g. "Amoxicillin"). */
  query: string;
  /** The words on the prescription that matched (as read). */
  matchedText: string;
  /** Strength written next to it on the prescription, e.g. "500mg", if any. */
  strength: string | null;
  /** Catalogue medicines with this name, best guess first (same strength as written). */
  medicineIds: number[];
  /** At least one of them is in stock at a pharmacy right now. */
  inStock: boolean;
  /** 0 = exact; higher = more character mistakes. */
  score: number;
  /** Line of the text where it was found (0-based). */
  line: number;
  /** Word position in that line (0-based). */
  position: number;
}

/** Words that describe the form or amount, not the medicine: never matched on their own. */
const NOT_NAMES = new Set([
  'mg', 'g', 'ml', 'mcg', 'ug', 'iu', 'tab', 'tabs', 'tablet', 'tablets', 'cap', 'caps', 'capsule',
  'capsules', 'syrup', 'suspension', 'susp', 'injection', 'inj', 'cream', 'ointment', 'gel', 'drops',
  'solution', 'sol', 'oral', 'powder', 'sachet', 'spray', 'inhaler', 'forte', 'plus', 'extra', 'sr', 'xr',
  'er', 'retard', 'and', 'with', 'for', 'the', 'of',
]);

const STRENGTH = /(\d+(?:[.,]\d+)?)\s*(mg|g|ml|mcg|µg|ug|iu)\b/i;

/** The words of a catalogue name that identify the medicine ("Paracetamol 500mg Tablets" -> ["paracetamol"]). */
export const nameWords = (name: string | null | undefined): string[] =>
  normalizeSearchText(name)
    .split(' ')
    .filter((w) => w.length >= 3 && /[a-z]/.test(w) && !/^\d/.test(w) && !NOT_NAMES.has(w));

/** The same words as `nameWords`, with the catalogue's own capitals ("Co-trimoxazole"). */
const displayName = (name: string): string => {
  const words = name.trim().split(/\s+/).filter((w) => nameWords(w).length > 0);
  return words.length ? words.join(' ') : name.trim();
};

/**
 * Characters OCR confuses with each other, folded to one: i/l/1 (and |), o/0, s/5, b/8,
 * "rn" read for "m". Both the text and the names are compared in this form.
 */
const lookalike = (s: string): string =>
  s.replace(/rn/g, 'm').replace(/[il1|]/g, 'l').replace(/0/g, 'o').replace(/5/g, 's').replace(/8/g, 'b');

/** Typos allowed for a name of this length (OCR makes more mistakes on longer words). */
const allowed = (len: number) => (len < 5 ? 0 : len < 8 ? 1 : len < 12 ? 2 : 3);

interface Term {
  words: string[];
  joined: string;
  /** `joined` in look-alike form. */
  folded: string;
  display: string;
  entries: CatalogueEntry[];
}

/** One search term per distinct name (medicine, generic or brand), with every medicine it covers. */
const buildTerms = (catalogue: CatalogueEntry[]): Term[] => {
  const terms = new Map<string, Term>();
  for (const entry of catalogue) {
    for (const name of [entry.medicine_name, entry.generic_name, entry.brand_name]) {
      const words = nameWords(name);
      const joined = words.join('');
      if (!name || joined.length < 4) continue; // too short to find reliably in noisy text
      const term = terms.get(joined) ?? { words, joined, folded: lookalike(joined), display: displayName(name), entries: [] };
      if (!term.entries.includes(entry)) term.entries.push(entry);
      terms.set(joined, term);
    }
  }
  return mergeNearDuplicates([...terms.values()])
    // Longer names first, so "Amoxicillin Clavulanate" wins over "Amoxicillin" on the same words.
    .sort((a, b) => b.words.length - a.words.length || b.joined.length - a.joined.length);
};

/**
 * Catalogues contain spelling variants ("Amoxicillin" and "Amoxicilin"). Names one character
 * apart are one medicine to the patient: merge them, and search with the name that's in stock.
 */
const mergeNearDuplicates = (terms: Term[]): Term[] => {
  const inStock = (t: Term) => t.entries.filter((e) => !!e.in_stock).length;
  const buckets = new Map<string, Term[]>();
  const kept: Term[] = [];
  for (const term of [...terms].sort((a, b) => inStock(b) - inStock(a) || b.entries.length - a.entries.length)) {
    const key = term.folded.slice(0, 3);
    const bucket = buckets.get(key) ?? [];
    const twin = term.folded.length >= 6
      ? bucket.find((t) => t.words.length === term.words.length && editDistance(t.folded, term.folded, 1) <= 1)
      : undefined;
    if (twin) {
      for (const e of term.entries) if (!twin.entries.includes(e)) twin.entries.push(e);
      continue;
    }
    bucket.push(term);
    buckets.set(key, bucket);
    kept.push(term);
  }
  return kept;
};

const sameStrength = (a: string | null | undefined, b: string | null): boolean =>
  !!a && !!b && normalizeSearchText(a).replace(/ /g, '') === normalizeSearchText(b).replace(/ /g, '');

/**
 * Medicines from the catalogue that appear in the prescription text, in the order they are
 * written. Each name is reported once.
 */
export function matchPrescriptionText(text: string, catalogue: CatalogueEntry[], max = 10): PrescriptionMatch[] {
  const terms = buildTerms(catalogue);
  const lines = String(text || '').split(/\r?\n/).slice(0, 200);
  const found: PrescriptionMatch[] = [];
  const usedTerms = new Set<string>();
  const coveredMedicines = new Set<number>();

  lines.forEach((rawLine, lineIndex) => {
    const words = normalizeSearchText(rawLine).split(' ').filter(Boolean);
    if (words.length === 0) return;
    const taken = new Array(words.length).fill(false); // words already used by a longer name
    const strengthMatch = STRENGTH.exec(rawLine);
    const strength = strengthMatch ? `${strengthMatch[1].replace(',', '.')}${strengthMatch[2].toLowerCase()}` : null;

    for (const term of terms) {
      if (usedTerms.has(term.joined)) continue;
      const n = term.words.length;
      let best: { at: number; span: number; score: number } | null = null;
      // Compare the name with 1..n+1 neighbouring words, joined: OCR splits and joins words.
      for (let start = 0; start < words.length; start++) {
        if (taken[start]) continue;
        for (let span = Math.max(1, n - 1); span <= n + 1 && start + span <= words.length; span++) {
          if (taken.slice(start, start + span).some(Boolean)) break;
          const candidate = words.slice(start, start + span).join('');
          const folded = lookalike(candidate);
          if (folded[0] !== term.folded[0]) continue; // OCR rarely gets the first letter wrong
          const max = allowed(term.joined.length);
          let d: number;
          if (candidate === term.joined) d = 0;
          else {
            d = editDistance(folded, term.folded, max);
            if (d === 0) d = 0.5; // only look-alike characters differ
          }
          if (d <= max && (!best || d < best.score)) best = { at: start, span, score: d };
        }
      }
      if (!best) continue;

      for (let i = best.at; i < best.at + best.span; i++) taken[i] = true;
      usedTerms.add(term.joined);
      const ids = term.entries.map((e) => Number(e.medicine_id));
      // A brand and its generic name on the same line point to the same medicine: report it once.
      if (ids.every((id) => coveredMedicines.has(id))) continue;
      ids.forEach((id) => coveredMedicines.add(id));

      const ordered = [...term.entries].sort(
        (a, b) => Number(sameStrength(b.strength, strength)) - Number(sameStrength(a.strength, strength))
          || Number(!!b.in_stock) - Number(!!a.in_stock),
      );
      found.push({
        query: term.display,
        matchedText: words.slice(best.at, best.at + best.span).join(' '),
        strength,
        medicineIds: ordered.map((e) => Number(e.medicine_id)),
        inStock: term.entries.some((e) => !!e.in_stock),
        score: best.score,
        line: lineIndex,
        position: best.at,
      });
    }
  });

  // Reading order: top to bottom, left to right.
  return found.sort((a, b) => a.line - b.line || a.position - b.position).slice(0, max);
}
