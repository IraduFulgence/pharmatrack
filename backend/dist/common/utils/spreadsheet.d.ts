export declare function readSheetRows(buffer: Buffer): Record<string, unknown>[];
export declare function cell(row: Record<string, unknown>, ...names: string[]): unknown;
export declare const text: (v: unknown) => string;
export declare function num(v: unknown): number | null;
export declare function isoDate(v: unknown): string | null;
export declare function yesNo(v: unknown): boolean | null;
export declare function list(v: unknown): string[];
