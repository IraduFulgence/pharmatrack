/**
 * A pharmacy's own catalogue copy (oc) of a global medicine (m).
 *
 * When a pharmacy registers a medicine it gets its own copy, synced to (or linked with) a global
 * medicine that the stock is kept on. The pharmacy sees its copy's name and description; safety
 * details (prescription, age limits, category, what it treats) always come from the global
 * medicine, which admins manage, because patients and the POS rely on them.
 *
 * Use with a medicines alias `m`. `pharmacyParam` is the SQL placeholder holding the pharmacy ID
 * (e.g. '$1'), or 'NULL' for no pharmacy.
 */
export const OWN_COPY_JOIN = (pharmacyParam: string) =>
  `LEFT JOIN public.medicines oc ON oc.pharmacy_id = ${pharmacyParam} AND oc.global_medicine_id = m.medicine_id`;

export const OWN_COPY_COLUMNS = `
  COALESCE(oc.medicine_name, m.medicine_name) AS medicine_name,
  COALESCE(oc.generic_name, m.generic_name) AS generic_name,
  COALESCE(oc.brand_name, m.brand_name) AS brand_name,
  COALESCE(oc.strength, m.strength) AS strength,
  COALESCE(oc.dosage_form, m.dosage_form) AS dosage_form,
  COALESCE(oc.description, m.description) AS description,
  oc.medicine_id AS own_copy_id,
  (m.pharmacy_id IS NULL OR m.global_medicine_id IS NOT NULL) AS safety_managed_globally,
  (m.pharmacy_id IS NULL AND NOT m.admin_reviewed) AS awaiting_admin_review`;
