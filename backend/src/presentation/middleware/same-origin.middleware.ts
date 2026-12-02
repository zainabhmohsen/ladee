import { ForbiddenException, Inject, Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { ENV, Env } from '../../infrastructure/config/env';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Anything that sends data must come from the LADEE site itself (browsers always send
 * Origin on such requests) and carry JSON. Reading pages is open to all.
 */
@Injectable()
export class SameOriginMiddleware implements NestMiddleware {
  constructor(@Inject(ENV) private readonly env: Env) {}

  use(req: Request, _res: Response, next: NextFunction) {
    if (SAFE.has(req.method)) return next();
    const origin = req.headers.origin;
    if (origin && !this.env.WEB_ORIGIN.includes(origin)) throw new ForbiddenException('Requests must come from the LADEE site');
    const hasBody = Number(req.headers['content-length'] ?? 0) > 0;
    if (hasBody && !req.is('application/json')) throw new ForbiddenException('Send JSON');
    next();
  }
}
