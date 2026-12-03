import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { mergeMap, type Observable } from 'rxjs';
import { CacheService, CATALOGUE_CACHE } from './cache.service.js';

const READS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Put on controllers (or routes) whose writes change what patients see in the catalogue:
 * stock, prices, medicines, categories, pharmacy approval. After a write succeeds it clears
 * the catalogue cache before the response is sent, so the next read is fresh.
 * Failed requests change nothing, so they don't clear it.
 */
@Injectable()
export class InvalidateCatalogueInterceptor implements NestInterceptor {
  constructor(private readonly cache: CacheService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const method = context.switchToHttp().getRequest<Request>().method;
    if (READS.has(method)) return next.handle();

    return next.handle().pipe(
      mergeMap(async (body) => {
        await this.cache.invalidate(CATALOGUE_CACHE);
        return body;
      }),
    );
  }
}
