import { env } from 'cloudflare:workers';
import { defineMiddleware } from 'astro:middleware';
import {
  isAdminPath,
  verifyAdminRequest,
  type AdminAuthEnv,
} from '@/lib/security/access-auth';
import { applySecurityHeaders } from '@/lib/security/headers';

export const onRequest = defineMiddleware(async (context, next) => {
  const pathname = context.url.pathname;
  const isAdmin = isAdminPath(pathname);

  if (isAdmin) {
    const auth = await verifyAdminRequest(
      context.request,
      env as unknown as AdminAuthEnv
    );

    if (!auth.ok) {
      const headers = new Headers({
        'Cache-Control': 'no-store, private',
        'X-Robots-Tag': 'noindex, nofollow',
      });
      applySecurityHeaders(headers);

      if (pathname.startsWith('/api/admin/')) {
        headers.set('Content-Type', 'application/json; charset=utf-8');
        return new Response(JSON.stringify({ error: auth.message }), {
          status: auth.status,
          headers,
        });
      }

      headers.set('Content-Type', 'text/plain; charset=utf-8');
      return new Response(auth.message, {
        status: auth.status,
        headers,
      });
    }

    context.locals.adminEmail = auth.email;
    context.locals.adminAuthMode = auth.mode;
  }

  const response = await next();
  const headers = new Headers(response.headers);

  applySecurityHeaders(headers, {
    allow17Track: pathname.startsWith('/rastreo'),
  });

  if (isAdmin) {
    headers.set('Cache-Control', 'no-store, private');
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
