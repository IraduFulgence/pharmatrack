import { describe, it, expect, vi } from 'vitest';
import { GuestThrottlerGuard, PublicCatalogueController, availabilitySummary } from './public-catalogue.controller.js';

describe('PublicCatalogueController', () => {
  const pharmacies = [
    {
      pharmacy_id: 1, pharmacy_name: 'Alpha Save', phone_number: '+250788000001', location_address: 'Muhima',
      latitude: '-1.94', longitude: '30.06', available_quantity: 10, lowest_price: '1200.00', highest_price: '1500.00',
    },
    {
      pharmacy_id: 2, pharmacy_name: 'Beta Care', phone_number: '+250788000002', location_address: 'Remera',
      latitude: '-1.95', longitude: '30.11', available_quantity: 3, lowest_price: '1000.00', highest_price: '1000.00',
    },
  ];

  it('gives guests the number of pharmacies and the price range, never which pharmacies or where', async () => {
    const marketplace = {
      getMedicinePharmacies: vi.fn().mockResolvedValue({
        data: { medicine: { medicine_id: 5, medicine_name: 'Paracetamol 500mg' }, pharmacies },
      }),
    };
    const controller = new PublicCatalogueController(marketplace as any);

    const res: any = await controller.getMedicine(5);

    expect(res.data.availability).toEqual({ in_stock: true, pharmacy_count: 2, lowest_price: 1000, highest_price: 1500 });
    const body = JSON.stringify(res);
    for (const secret of ['Alpha Save', 'Beta Care', 'Muhima', 'Remera', '+250788', '-1.94', 'pharmacy_id']) {
      expect(body).not.toContain(secret);
    }
  });

  it('says when no pharmacy has it', () => {
    expect(availabilitySummary([])).toEqual({ in_stock: false, pharmacy_count: 0, lowest_price: null, highest_price: null });
  });

  it('searches the same cached catalogue patients use, 24 at a time by default', async () => {
    const marketplace = { getMedicines: vi.fn().mockResolvedValue({ data: [] }) };
    const controller = new PublicCatalogueController(marketplace as any);
    await controller.searchMedicines('paractmol');
    expect(marketplace.getMedicines).toHaveBeenCalledWith('paractmol', '24', undefined);
  });
});

describe('GuestThrottlerGuard', () => {
  const tracker = (req: object) => (GuestThrottlerGuard.prototype as any).getTracker.call({}, req);

  it("counts by the address Render's proxy saw, not one the visitor made up", async () => {
    expect(await tracker({ headers: { 'x-forwarded-for': '6.6.6.6, 41.186.1.2' }, ip: '10.0.0.1' })).toBe('41.186.1.2');
    expect(await tracker({ headers: {}, ip: '10.0.0.1' })).toBe('10.0.0.1');
  });
});
