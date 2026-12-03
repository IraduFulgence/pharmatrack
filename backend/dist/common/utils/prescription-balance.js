export const dispensedUnitsSql = (prescriptionIdExpr, medicineIdExpr) => `COALESCE((
  SELECT SUM(si.quantity - COALESCE(si.returned_quantity, 0))
  FROM public.sale_items si
  JOIN public.sales s ON s.sale_id = si.sale_id
  WHERE s.prescription_id = ${prescriptionIdExpr}
    AND s.sale_status IN ('COMPLETED', 'REFUNDED')
    AND si.medicine_id = ${medicineIdExpr}
), 0)`;
export const SYNC_PRESCRIPTION_STATUS_SQL = `
  UPDATE public.prescriptions pr
  SET status = CASE WHEN EXISTS (
        SELECT 1
        FROM public.prescription_items pi
        WHERE pi.prescription_id = pr.prescription_id
        GROUP BY pi.medicine_id
        HAVING SUM(pi.quantity) > ${dispensedUnitsSql('pr.prescription_id', 'pi.medicine_id')}
      ) THEN 'ACTIVE' ELSE 'FULFILLED' END
  WHERE pr.prescription_id = $1
    AND pr.status IN ('ACTIVE', 'FULFILLED')`;
export async function getPrescriptionBalance(db, prescriptionId, openOrders) {
    const res = await db.query(`SELECT
       pi.medicine_id,
       m.medicine_name,
       m.strength,
       SUM(pi.quantity)::INTEGER AS prescribed,
       ${dispensedUnitsSql('$1', 'pi.medicine_id')}::INTEGER AS dispensed,
       CASE WHEN $2::BIGINT IS NULL THEN 0 ELSE COALESCE((
         SELECT SUM(oi.quantity)
         FROM public.marketplace_order_items oi
         JOIN public.marketplace_orders o ON o.order_id = oi.order_id
         WHERE COALESCE(o.ordered_for_patient_id, o.patient_id) = $2
           AND LOWER(o.prescription_reference) = LOWER($3)
           AND o.status IN ('PENDING', 'ACCEPTED', 'READY_FOR_COLLECTION')
           AND ($4::BIGINT IS NULL OR o.order_id <> $4)
           AND oi.medicine_id = pi.medicine_id
       ), 0) END::INTEGER AS reserved
     FROM public.prescription_items pi
     JOIN public.medicines m ON m.medicine_id = pi.medicine_id
     WHERE pi.prescription_id = $1
     GROUP BY pi.medicine_id, m.medicine_name, m.strength
     ORDER BY MIN(pi.prescription_item_id)`, [
        prescriptionId,
        openOrders?.patientId ?? null,
        openOrders?.reference ?? null,
        openOrders?.excludeOrderId ?? null,
    ]);
    return res.rows.map((r) => {
        const prescribed = Number(r.prescribed);
        const dispensed = Number(r.dispensed);
        const reserved = Number(r.reserved);
        return {
            medicineId: Number(r.medicine_id),
            medicineName: r.medicine_name,
            strength: r.strength ?? null,
            prescribed,
            dispensed,
            reserved,
            remaining: Math.max(0, prescribed - dispensed - reserved),
        };
    });
}
export function prescriptionQuantityProblems(balance, wanted) {
    const byMedicine = new Map(balance.map((b) => [b.medicineId, b]));
    const totals = new Map();
    for (const w of wanted) {
        const prev = totals.get(w.medicineId);
        totals.set(w.medicineId, { name: w.medicineName, quantity: (prev?.quantity || 0) + w.quantity });
    }
    const problems = [];
    for (const [medicineId, { name, quantity }] of totals) {
        const b = byMedicine.get(medicineId);
        if (!b) {
            problems.push(`${name} is not on this prescription.`);
            continue;
        }
        if (quantity <= b.remaining)
            continue;
        const used = b.dispensed + b.reserved;
        if (b.remaining === 0) {
            problems.push(`${name}: all ${b.prescribed} prescribed ${b.reserved > 0 && b.dispensed === 0 ? 'are already in another order' : 'have already been given out'}.`);
        }
        else if (used > 0) {
            problems.push(`${name}: ${quantity} requested but only ${b.remaining} of the ${b.prescribed} prescribed are left (${used} already ${b.reserved > 0 ? 'given out or ordered' : 'given out'}).`);
        }
        else {
            problems.push(`${name}: ${quantity} requested but only ${b.prescribed} prescribed.`);
        }
    }
    return problems;
}
//# sourceMappingURL=prescription-balance.js.map