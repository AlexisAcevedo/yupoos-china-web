import { z, type ZodError } from 'zod';
import { purgePublicCaches } from '@/lib/cache/public-cache';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, private',
};

export function jsonOk(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: NO_STORE_HEADERS,
  });
}

export function jsonError(message: string, status = 400, details?: unknown): Response {
  return new Response(
    JSON.stringify({
      error: message,
      ...(details !== undefined ? { details } : {}),
    }),
    {
      status,
      headers: NO_STORE_HEADERS,
    }
  );
}

export function jsonValidationError(message: string, err: ZodError): Response {
  return jsonError(message, 400, z.flattenError(err));
}

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function schedulePublicCachePurge(
  origin: string,
  locals: App.Locals,
  vendorSlugs: string[] = []
): Promise<void> {
  const promise = purgePublicCaches(origin, vendorSlugs);
  if (locals.cfContext?.waitUntil) {
    locals.cfContext.waitUntil(promise);
  } else {
    await promise;
  }
}

export function isUniqueConstraintError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return (
    message.includes('UNIQUE constraint failed') ||
    message.includes('SQLITE_CONSTRAINT_UNIQUE')
  );
}
