export function describeAgeLimit(minAge, maxAge) {
    const min = minAge ?? null;
    const max = maxAge ?? null;
    if (min === null && max === null)
        return null;
    if (min !== null && max !== null)
        return `${min} to ${max} years`;
    if (min !== null)
        return `From ${min} years`;
    return `Up to ${max} years`;
}
export function ageLimitProblems(age, who, items) {
    if (age === null || !Number.isFinite(age))
        return [];
    const problems = [];
    const seen = new Set();
    for (const it of items) {
        if (seen.has(it.name))
            continue;
        seen.add(it.name);
        if (it.minAge !== null && it.minAge !== undefined && age < it.minAge) {
            problems.push(`${it.name} is not for patients under ${it.minAge}; ${who} is ${age}.`);
        }
        else if (it.maxAge !== null && it.maxAge !== undefined && age > it.maxAge) {
            problems.push(`${it.name} is only for patients up to ${it.maxAge}; ${who} is ${age}.`);
        }
    }
    return problems;
}
//# sourceMappingURL=age-limits.js.map