export const normalizeSearchText = (value) => (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export const editDistance = (a, b, max = Infinity) => {
    if (Math.abs(a.length - b.length) > max)
        return max + 1;
    let prevPrev = [];
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        let rowMin = i;
        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
                v = Math.min(v, prevPrev[j - 2] + 1);
            }
            cur[j] = v;
            if (v < rowMin)
                rowMin = v;
        }
        if (rowMin > max)
            return max + 1;
        prevPrev = prev;
        prev = cur;
    }
    return prev[b.length];
};
const allowedTypos = (len) => (len < 4 ? 0 : len < 6 ? 1 : len < 9 ? 2 : 3);
const subsequenceSpan = (query, text) => {
    let best = null;
    for (let start = text.indexOf(query[0]); start !== -1; start = text.indexOf(query[0], start + 1)) {
        let qi = 1;
        let ti = start + 1;
        while (qi < query.length && ti < text.length) {
            if (text[ti] === query[qi])
                qi++;
            ti++;
        }
        if (qi < query.length)
            break;
        const span = ti - start;
        if (best === null || span < best)
            best = span;
    }
    return best;
};
const scoreWord = (q, name) => {
    if (!q || !name)
        return null;
    const words = name.split(' ');
    if (words.some((w) => w.startsWith(q)))
        return 0;
    if (name.includes(q))
        return 1;
    const typos = allowedTypos(q.length);
    if (typos > 0) {
        let bestTypos = Infinity;
        for (const w of words) {
            bestTypos = Math.min(bestTypos, editDistance(q, w, typos), editDistance(q, w.slice(0, q.length), typos));
        }
        if (bestTypos <= typos)
            return 2 + bestTypos;
    }
    if (q.length >= 4) {
        const spaceless = name.replace(/ /g, '');
        const span = subsequenceSpan(q, spaceless);
        if (span !== null && span <= Math.ceil(q.length * 1.6) && words.some((w) => w[0] === q[0])) {
            return 6 + (span - q.length) / q.length;
        }
    }
    return null;
};
export const fuzzyScore = (query, names) => {
    const qWords = normalizeSearchText(query).split(' ').filter(Boolean);
    const normalized = names.map(normalizeSearchText).filter(Boolean);
    if (qWords.length === 0 || normalized.length === 0)
        return null;
    const joined = qWords.join('');
    let wholeBest = null;
    for (const n of normalized) {
        const s = scoreWord(joined, n) ?? scoreWord(joined, n.replace(/ /g, ''));
        if (s !== null && (wholeBest === null || s < wholeBest))
            wholeBest = s;
    }
    let total = 0;
    for (const q of qWords) {
        let best = null;
        for (const n of normalized) {
            const s = scoreWord(q, n);
            if (s !== null && (best === null || s < best))
                best = s;
        }
        if (best === null)
            return wholeBest;
        total += best;
    }
    const perWord = total / qWords.length;
    return wholeBest === null ? perWord : Math.min(perWord, wholeBest);
};
export const rankByFuzzy = (items, query, namesOf) => items
    .map((item, index) => ({ item, index, score: fuzzyScore(query, namesOf(item)) }))
    .filter((x) => x.score !== null)
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map((x) => x.item);
//# sourceMappingURL=fuzzy-match.js.map