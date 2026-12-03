import { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { type Observable } from 'rxjs';
import { CacheService } from './cache.service.js';
export declare class InvalidateCatalogueInterceptor implements NestInterceptor {
    private readonly cache;
    constructor(cache: CacheService);
    intercept(context: ExecutionContext, next: CallHandler): Observable<unknown>;
}
