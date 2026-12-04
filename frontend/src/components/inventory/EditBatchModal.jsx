import React, { useState } from 'react';
import { X, Save, Loader2, Info } from 'lucide-react';
import { inventoryService } from '../../services/inventoryService';

const inputCls = 'w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm dark:bg-gray-800 dark:text-white';
const labelCls = 'block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1';

const STATUSES = [
  ['ACTIVE', 'Active (can be sold)'],
  ['EXPIRED', 'Expired'],
  ['DEPLETED', 'Depleted'],
  ['DISCARDED', 'Discarded'],
];

const dateOnly = (v) => (v ? String(v).slice(0, 10) : '');
const numOrEmpty = (v) => (v === null || v === undefined || v === '' ? '' : String(v));

/**
 * Edit a stock batch: batch number, expiry, prices, reorder level and status.
 * Quantity is not edited here: it changes through stock-in and adjustments, which are recorded.
 */
export default function EditBatchModal({ batch, medicineName, onClose, onSaved }) {
  const id = batch.inventory_id || batch.id;
  const initial = {
    batchNumber: batch.batch_number || batch.batchNumber || '',
    expiryDate: dateOnly(batch.expiry_date || batch.expiryDate),
    purchasePrice: numOrEmpty(batch.purchase_price ?? batch.purchasePrice),
    sellingPrice: numOrEmpty(batch.selling_price ?? batch.sellingPrice ?? batch.unit_price ?? batch.unitPrice),
    reorderLevel: numOrEmpty(batch.reorder_level ?? batch.reorderLevel),
    status: batch.status || 'ACTIVE',
  };
  const [form, setForm] = useState(initial);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Send only what changed.
    const changes = {};
    if (form.batchNumber.trim() !== initial.batchNumber) changes.batchNumber = form.batchNumber.trim();
    if (form.expiryDate !== initial.expiryDate) changes.expiryDate = form.expiryDate;
    if (form.purchasePrice !== initial.purchasePrice && form.purchasePrice !== '') changes.purchasePrice = Number(form.purchasePrice);
    if (form.sellingPrice !== initial.sellingPrice && form.sellingPrice !== '') changes.sellingPrice = Number(form.sellingPrice);
    if (form.reorderLevel !== initial.reorderLevel && form.reorderLevel !== '') changes.reorderLevel = Number(form.reorderLevel);
    if (form.status !== initial.status) changes.status = form.status;

    if (!changes.batchNumber && form.batchNumber.trim() === '') {
      setError('Batch number cannot be empty.');
      return;
    }
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    const purchase = Number(form.purchasePrice || 0);
    const selling = Number(form.sellingPrice || 0);
    if (form.purchasePrice !== '' && form.sellingPrice !== '' && selling < purchase
      && !window.confirm('The selling price is lower than the purchase price. Save anyway?')) {
      return;
    }

    setIsSaving(true);
    try {
      const res = await inventoryService.updateBatch(id, changes);
      onSaved(res?.data || { ...batch, ...changes });
    } catch (err) {
      setError(err.message || 'Could not update this batch.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50" role="dialog" aria-modal="true" aria-labelledby="edit-batch-title">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h3 id="edit-batch-title" className="font-bold text-gray-900 dark:text-white">Edit batch</h3>
            {medicineName && <p className="text-xs text-gray-500">{medicineName}</p>}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Close"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm" role="alert">{error}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="eb-number" className={labelCls}>Batch number</label>
              <input id="eb-number" className={inputCls} value={form.batchNumber} onChange={set('batchNumber')} maxLength={100} required />
            </div>
            <div>
              <label htmlFor="eb-expiry" className={labelCls}>Expiry date</label>
              <input id="eb-expiry" type="date" className={inputCls} value={form.expiryDate} onChange={set('expiryDate')} />
            </div>
            <div>
              <label htmlFor="eb-purchase" className={labelCls}>Purchase price (RWF per unit)</label>
              <input id="eb-purchase" type="number" min="0" step="0.01" className={inputCls} value={form.purchasePrice} onChange={set('purchasePrice')} />
            </div>
            <div>
              <label htmlFor="eb-selling" className={labelCls}>Selling price (RWF per unit)</label>
              <input id="eb-selling" type="number" min="0" step="0.01" className={inputCls} value={form.sellingPrice} onChange={set('sellingPrice')} />
            </div>
            <div>
              <label htmlFor="eb-reorder" className={labelCls}>Reorder level</label>
              <input id="eb-reorder" type="number" min="0" step="1" className={inputCls} value={form.reorderLevel} onChange={set('reorderLevel')} />
            </div>
            <div>
              <label htmlFor="eb-status" className={labelCls}>Status</label>
              <select id="eb-status" className={inputCls} value={form.status} onChange={set('status')}>
                {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>

          <p className="flex items-start gap-2 text-xs text-gray-500">
            <Info size={14} className="shrink-0 mt-0.5" />
            To change the quantity, use Adjust (damaged, lost, physical count…) or Stock In, so every change is recorded.
          </p>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg font-semibold hover:bg-gray-200 transition-colors">Cancel</button>
            <button type="submit" disabled={isSaving} className="flex-1 flex justify-center items-center gap-2 py-2.5 bg-[#007a55] text-white rounded-lg font-semibold hover:bg-[#006645] transition-colors disabled:opacity-70">
              {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              {isSaving ? 'Saving...' : 'Save batch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
