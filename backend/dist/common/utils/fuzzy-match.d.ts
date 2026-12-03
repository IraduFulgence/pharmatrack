export declare const normalizeSearchText: (value: string | null | undefined) => string;
export declare const editDistance: (a: string, b: string, max?: number) => number;
export declare const fuzzyScore: (query: string, names: Array<string | null | undefined>) => number | null;
export declare const rankByFuzzy: <T>(items: T[], query: string, namesOf: (item: T) => Array<string | null | undefined>) => T[];
