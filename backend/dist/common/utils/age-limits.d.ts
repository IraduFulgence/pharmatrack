export interface AgeLimited {
    name: string;
    minAge: number | null;
    maxAge: number | null;
}
export declare function describeAgeLimit(minAge: number | null | undefined, maxAge: number | null | undefined): string | null;
export declare function ageLimitProblems(age: number | null, who: string, items: AgeLimited[]): string[];
