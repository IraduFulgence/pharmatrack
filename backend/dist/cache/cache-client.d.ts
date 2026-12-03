export declare const REDIS_CLIENT: unique symbol;
export interface CacheClient {
    readonly status: string;
    get(key: string): Promise<string | null>;
    set(key: string, value: string, mode: 'EX', seconds: number): Promise<unknown>;
    incr(key: string): Promise<number>;
    quit(): Promise<unknown>;
}
