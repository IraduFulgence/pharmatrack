var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { REDIS_CLIENT } from './cache-client.js';
export const CATALOGUE_CACHE = 'catalogue';
export const DIRECTIONS_CACHE = 'directions';
export const CACHE_TTL = {
    catalogue: 60,
    categories: 60 * 60,
    directions: 24 * 60 * 60,
};
const versionKey = (namespace) => `pt:${namespace}:version`;
let CacheService = class CacheService {
    client;
    logger = new Logger('Cache');
    constructor(client = null) {
        this.client = client;
    }
    get ready() {
        return this.client !== null && this.client.status === 'ready';
    }
    async wrap(namespace, key, ttlSeconds, load) {
        if (!this.ready)
            return load();
        const client = this.client;
        let fullKey;
        try {
            const version = (await client.get(versionKey(namespace))) ?? '0';
            fullKey = `pt:${namespace}:v${version}:${key}`;
            const cached = await client.get(fullKey);
            if (cached !== null) {
                this.logger.debug(`HIT  ${fullKey}`);
                return JSON.parse(cached);
            }
        }
        catch (err) {
            this.logger.warn(`Cache read failed, reading the database: ${err.message}`);
            return load();
        }
        this.logger.debug(`MISS ${fullKey}`);
        const value = await load();
        client.set(fullKey, JSON.stringify(value), 'EX', ttlSeconds).catch((err) => {
            this.logger.warn(`Cache write failed: ${err.message}`);
        });
        return value;
    }
    async invalidate(namespace) {
        if (!this.ready)
            return;
        try {
            await this.client.incr(versionKey(namespace));
        }
        catch (err) {
            this.logger.warn(`Cache invalidation failed (entries expire with their TTL): ${err.message}`);
        }
    }
    async onModuleDestroy() {
        await this.client?.quit().catch(() => undefined);
    }
};
CacheService = __decorate([
    Injectable(),
    __param(0, Optional()),
    __param(0, Inject(REDIS_CLIENT)),
    __metadata("design:paramtypes", [Object])
], CacheService);
export { CacheService };
//# sourceMappingURL=cache.service.js.map