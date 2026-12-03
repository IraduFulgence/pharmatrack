import * as XLSX from 'xlsx';
export function readSheetRows(buffer) {
    const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
    const first = wb.SheetNames[0];
    if (!first)
        return [];
    return XLSX.utils.sheet_to_json(wb.Sheets[first], { defval: '', raw: true });
}
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export function cell(row, ...names) {
    const wanted = names.map(norm);
    for (const key of Object.keys(row)) {
        if (wanted.includes(norm(key))) {
            const v = row[key];
            if (v !== undefined && v !== null && String(v).trim() !== '')
                return v;
        }
    }
    return '';
}
export const text = (v) => (v instanceof Date ? isoFromDate(v) : String(v ?? '').trim());
export function num(v) {
    if (typeof v === 'number')
        return v;
    const s = String(v ?? '').trim();
    if (s === '')
        return null;
    const cleaned = s.replace(/[\s,]/g, '');
    return /^-?\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : NaN;
}
const isoFromDate = (d) => new Date(d.getTime() + 12 * 3600 * 1000).toISOString().slice(0, 10);
const pad = (n) => String(n).padStart(2, '0');
const valid = (y, m, d) => {
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};
export function isoDate(v) {
    if (v instanceof Date)
        return isNaN(v.getTime()) ? null : isoFromDate(v);
    if (typeof v === 'number' && v > 20000 && v < 80000) {
        return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000).toISOString().slice(0, 10);
    }
    const s = String(v ?? '').trim();
    let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
    if (m) {
        const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
        return valid(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
    }
    m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
    if (m) {
        const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
        return valid(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
    }
    return null;
}
export function yesNo(v) {
    if (typeof v === 'boolean')
        return v;
    const s = String(v ?? '').trim().toLowerCase();
    if (['yes', 'y', 'true', '1', 'rx', 'oui'].includes(s))
        return true;
    if (['no', 'n', 'false', '0', 'otc', 'non'].includes(s))
        return false;
    return null;
}
export function list(v) {
    const seen = new Set();
    const out = [];
    for (const part of String(v ?? '').split(/[;,|\n]/)) {
        const item = part.trim().replace(/\s+/g, ' ');
        if (item && !seen.has(item.toLowerCase())) {
            seen.add(item.toLowerCase());
            out.push(item);
        }
    }
    return out;
}
//# sourceMappingURL=spreadsheet.js.map