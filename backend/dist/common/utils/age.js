export const MIN_SELF_REGISTRATION_AGE = 18;
export const APP_TIME_ZONE = process.env.APP_TIME_ZONE || 'Africa/Kigali';
export const todayIso = (timeZone = APP_TIME_ZONE, now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
const parts = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!m)
        return null;
    return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
};
export const isRealDate = (iso) => {
    const p = parts(iso);
    if (!p)
        return false;
    const dt = new Date(Date.UTC(p.y, p.m - 1, p.d));
    return dt.getUTCFullYear() === p.y && dt.getUTCMonth() === p.m - 1 && dt.getUTCDate() === p.d;
};
export const ageOn = (dobIso, today = todayIso()) => {
    const b = parts(dobIso);
    const t = parts(today);
    if (!b || !t)
        return NaN;
    let age = t.y - b.y;
    if (t.m < b.m || (t.m === b.m && t.d < b.d))
        age--;
    return age;
};
export const birthdayAtAge = (dobIso, years) => {
    const b = parts(dobIso);
    const y = b.y + years;
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const [m, d] = b.m === 2 && b.d === 29 && !leap ? [3, 1] : [b.m, b.d];
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};
export const birthYearFromRwandanNid = (nid) => {
    const m = /^[123](\d{4})\d{11}$/.exec((nid || '').trim());
    if (!m)
        return null;
    const year = Number(m[1]);
    return year >= 1900 && year <= new Date().getFullYear() ? year : null;
};
//# sourceMappingURL=age.js.map