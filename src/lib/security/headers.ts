export interface SecurityHeaderOptions {
  allow17Track?: boolean;
}

/**
 * Builds a strict Content-Security-Policy header value.
 * Only permits 17TRACK script and frame origins when explicitly enabled for the tracking route.
 */
export function buildContentSecurityPolicy(
  options: SecurityHeaderOptions = {}
): string {
  const allow17Track = Boolean(options.allow17Track);

  const scriptSrc = allow17Track
    ? "'self' 'unsafe-inline' https://www.17track.net"
    : "'self' 'unsafe-inline'";

  const frameSrc = allow17Track
    ? 'https://www.17track.net https://t.17track.net'
    : "'none'";

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    `frame-src ${frameSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}

/**
 * Applies defensive HTTP security headers to an outgoing response.
 */
export function applySecurityHeaders(
  headers: Headers,
  options: SecurityHeaderOptions = {}
): void {
  headers.set('Content-Security-Policy', buildContentSecurityPolicy(options));
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('X-Frame-Options', 'DENY');
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  );
}
