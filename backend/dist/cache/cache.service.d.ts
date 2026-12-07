import { OnModuleDestroy } from '@nestjs/common';
import { type CacheClient } from './cache-client.js';
export declare const CATALOGUE_CACHE = "catalogue";
export declare const DIRECTIONS_CACHE = "directions";
export declare const CACHE_TTL: {
    readonly catalogue: 60;
    readonly categories: number;
    readonly directions: number;
};
export declare class CacheService implements OnModuleDestroy {
    private readonly client;
    private readonly logger;
    constructor(client?: CacheClient | null);
    private get ready();
    wrap<T>(namespace: string, key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T>;
    invalidate(namespace: string): Promise<void>;
    onModuleDestroy(): Promise<void>;
}
