import { defineMiddleware } from 'astro:middleware';
import { applySecurityHeaders } from '@/lib/security/headers';

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  const headers = new Headers(response.headers);

  applySecurityHeaders(headers, {
    allow17Track: context.url.pathname.startsWith('/rastreo'),
  });

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
