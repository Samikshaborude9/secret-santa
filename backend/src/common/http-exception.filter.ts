import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';

/** Build an HttpException with the API's error shape: { error: { code, message }, ...extra } */
export function fail(status: number, code: string, message: string, extra: Record<string, unknown> = {}) {
  return new HttpException({ error: { code, message }, ...extra }, status);
}

const CODES: Record<number, string> = {
  400: 'BAD_REQUEST', 401: 'UNAUTHENTICATED', 403: 'FORBIDDEN', 404: 'NOT_FOUND',
  409: 'CONFLICT', 413: 'FILE_TOO_LARGE', 429: 'TOO_MANY_REQUESTS',
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private log = new Logger('Errors');

  catch(ex: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (ex instanceof HttpException) {
      const status = ex.getStatus();
      const r = ex.getResponse() as any;
      if (r && typeof r === 'object' && r.error) return res.status(status).json(r);
      const msg = Array.isArray(r?.message) ? r.message.join('; ') : r?.message ?? ex.message;
      return res.status(status).json({ error: { code: CODES[status] ?? 'ERROR', message: msg } });
    }
    this.log.error(ex instanceof Error ? ex.stack : String(ex));
    return res.status(500).json({ error: { code: 'INTERNAL', message: 'A snowdrift got in the way. Please try again.' } });
  }
}
