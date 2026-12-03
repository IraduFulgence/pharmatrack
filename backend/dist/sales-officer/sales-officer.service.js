var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
let SalesOfficerService = class SalesOfficerService {
    db;
    constructor(db) {
        this.db = db;
    }
    async getPharmacyId(salesOfficerId) {
        const { rows } = await this.db.query('SELECT pharmacy_id FROM public.sales_officers WHERE sales_officer_id = $1', [salesOfficerId]);
        if (rows.length === 0) {
            throw new NotFoundException('Sales officer not found');
        }
        return Number(rows[0].pharmacy_id);
    }
    async getInventory(salesOfficerId) {
        const pharmacyId = await this.getPharmacyId(salesOfficerId);
        const { rows } = await this.db.query(`SELECT ib.inventory_id, ib.batch_number, ib.quantity, ib.unit_price, ib.purchase_price, ib.selling_price,
              to_char(ib.expiry_date, 'YYYY-MM-DD') AS expiry_date, ib.reorder_level, ib.status,
              m.medicine_id, m.medicine_name, m.strength, m.dosage_form
       FROM public.inventory_batches ib
       JOIN public.medicines m ON m.medicine_id = ib.medicine_id
       WHERE ib.pharmacy_id = $1
       ORDER BY ib.expiry_date ASC NULLS LAST`, [pharmacyId]);
        return { success: true, message: 'Inventory retrieved', data: rows };
    }
    async getSales(salesOfficerId) {
        const pharmacyId = await this.getPharmacyId(salesOfficerId);
        const { rows } = await this.db.query('SELECT * FROM public.sales WHERE pharmacy_id = $1 ORDER BY created_at DESC', [pharmacyId]);
        return { success: true, message: 'Sales data retrieved', data: rows };
    }
    async getAssignments(salesOfficerId) {
        const pharmacyId = await this.getPharmacyId(salesOfficerId);
        try {
            const { rows } = await this.db.query('SELECT * FROM public.pharmacy_assignments WHERE pharmacy_id = $1 ORDER BY created_at DESC', [pharmacyId]);
            return { success: true, message: 'Assignments retrieved', data: rows };
        }
        catch {
            return { success: true, message: 'No assignments table; returning empty list', data: [] };
        }
    }
};
SalesOfficerService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [DatabaseService])
], SalesOfficerService);
export { SalesOfficerService };
//# sourceMappingURL=sales-officer.service.js.map