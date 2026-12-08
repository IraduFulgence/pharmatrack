import { describe, it, expect } from 'vitest';
import { matchPrescriptionText, nameWords, type CatalogueEntry } from './prescription-match.js';

const catalogue: CatalogueEntry[] = [
  { medicine_id: 1, medicine_name: 'Paracetamol 500mg', generic_name: 'Paracetamol', brand_name: 'Panadol', strength: '500mg', in_stock: true },
  { medicine_id: 2, medicine_name: 'Paracetamol 1g', generic_name: 'Paracetamol', brand_name: null, strength: '1g', in_stock: false },
  { medicine_id: 3, medicine_name: 'Amoxicillin 500mg Capsules', generic_name: 'Amoxicillin', brand_name: 'Amoxil', strength: '500mg', in_stock: true },
  { medicine_id: 4, medicine_name: 'Amoxicillin Clavulanate 625mg', generic_name: 'Amoxicillin Clavulanate', brand_name: 'Augmentin', strength: '625mg', in_stock: true },
  { medicine_id: 5, medicine_name: 'Co-trimoxazole 480mg', generic_name: 'Sulfamethoxazole Trimethoprim', brand_name: null, strength: '480mg', in_stock: false },
  { medicine_id: 6, medicine_name: 'Ibuprofen 400mg', generic_name: 'Ibuprofen', brand_name: 'Brufen', strength: '400mg', in_stock: true },
  { medicine_id: 7, medicine_name: 'ORS', generic_name: 'Oral rehydration salts', brand_name: null, strength: null, in_stock: true },
];

describe('nameWords', () => {
  it('keeps the words that name the medicine', () => {
    expect(nameWords('Amoxicillin 500mg Capsules')).toEqual(['amoxicillin']);
    expect(nameWords('Co-trimoxazole 480mg')).toEqual(['trimoxazole']);
    expect(nameWords('Paracetamol Syrup 120mg/5ml')).toEqual(['paracetamol']);
  });
});

describe('matchPrescriptionText', () => {
  it('finds medicines in a typical prescription, in the order written', () => {
    const text = [
      'KING FAISAL HOSPITAL KIGALI',
      'Dr. Mukamana Aline   Date: 02/12/2026',
      'Patient: Uwase Grace, 34 yrs',
      'Rx',
      '1. Amoxicillin 500mg caps  1 x 3 / day  7 days',
      '2. Paracetamol 500 mg tabs 2 x 3 / day if pain',
      'Signature',
    ].join('\n');
    const found = matchPrescriptionText(text, catalogue);
    expect(found.map((f) => f.query)).toEqual(['Amoxicillin', 'Paracetamol']);
    expect(found[0]).toMatchObject({ strength: '500mg', inStock: true, score: 0, line: 4 });
    // The strength on the prescription picks the 500mg paracetamol first.
    expect(found[1].medicineIds).toEqual([1, 2]);
  });

  it('tolerates OCR mistakes: look-alike digits, missing letters, split words', () => {
    const text = 'Amoxici11in 500mg\nParacetam0l 1g\nIbuprofn 400mg\nAug mentin 625';
    const found = matchPrescriptionText(text, catalogue);
    expect(found.map((f) => f.query)).toEqual(['Amoxicillin', 'Paracetamol', 'Ibuprofen', 'Augmentin']);
    expect(found[1].medicineIds[0]).toBe(2); // "1g" written: the 1g paracetamol first
  });

  it('prefers the longer name when both fit ("Amoxicillin Clavulanate" over "Amoxicillin")', () => {
    const found = matchPrescriptionText('Amoxicillin Clavulanate 625mg bd', catalogue);
    expect(found).toHaveLength(1);
    expect(found[0].query).toBe('Amoxicillin Clavulanate');
    expect(found[0].medicineIds).toEqual([4]);
  });

  it('reports a brand and its generic on the same prescription once (the generic name, which finds every brand)', () => {
    const found = matchPrescriptionText('Panadol (Paracetamol) 500mg', catalogue);
    expect(found.map((f) => f.query)).toEqual(['Paracetamol']);
  });

  it('finds a brand name on its own', () => {
    const found = matchPrescriptionText('Brufen 400 mg 1 x 3', catalogue);
    expect(found.map((f) => f.query)).toEqual(['Brufen']);
    expect(found[0].medicineIds).toEqual([6]);
  });

  it('says when a medicine is not in stock anywhere', () => {
    const [found] = matchPrescriptionText('Co-trimoxazole 480mg 2 x 2', catalogue);
    expect(found).toMatchObject({ query: 'Co-trimoxazole', inStock: false });
  });

  it('treats catalogue spelling variants as one medicine, searching the one in stock', () => {
    const withVariant: CatalogueEntry[] = [
      ...catalogue,
      { medicine_id: 8, medicine_name: 'Amoxicilin 250mg', generic_name: 'Amoxicilin', strength: '250mg', in_stock: true },
      { medicine_id: 9, medicine_name: 'Amoxicilin 500mg', generic_name: 'Amoxicilin', strength: '500mg', in_stock: true },
    ];
    const found = matchPrescriptionText('Am0x1c1l1n 500mg', withVariant);
    expect(found).toHaveLength(1);
    expect(found[0].query).toBe('Amoxicilin');
    expect(found[0].medicineIds.slice(0, 2)).toEqual([9, 3]); // 500mg ones first
  });

  it('does not match short names or ordinary words', () => {
    expect(matchPrescriptionText('Give ORS after each stool. Rest and drink water.', catalogue)).toEqual([]);
    expect(matchPrescriptionText('Patient: Paris Amani, ibu street', catalogue)).toEqual([]);
    expect(matchPrescriptionText('', catalogue)).toEqual([]);
  });

  it('does not accept a different first letter (keeps unrelated words out)', () => {
    expect(matchPrescriptionText('Maracetamol', catalogue)).toEqual([]);
  });
});
