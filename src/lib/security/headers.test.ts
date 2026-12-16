import { describe, expect, it } from 'vitest';
import { applySecurityHeaders, buildContentSecurityPolicy } from './headers';

describe('buildContentSecurityPolicy', () => {
  it('blocks frames, objects, and 17track by default', () => {
    const csp = buildContentSecurityPolicy();
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).not.toContain('17track.net');
  });

  it('permits 17track only on script-src and frame-src when allow17Track is true', () => {
    const csp = buildContentSecurityPolicy({ allow17Track: true });
    expect(csp).toContain("script-src 'self' 'unsafe-inline' https://www.17track.net");
    expect(csp).toContain("frame-src https://www.17track.net https://t.17track.net");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });
});

describe('applySecurityHeaders', () => {
  it('applies strict baseline headers to a Headers instance', () => {
    const headers = new Headers();
    applySecurityHeaders(headers);

    expect(headers.get('Content-Security-Policy')).toContain("frame-src 'none'");
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(headers.get('X-Frame-Options')).toBe('DENY');
    expect(headers.get('Permissions-Policy')).toBe(
      'camera=(), microphone=(), geolocation=(), payment=()'
    );
  });

  it('passes allow17Track option through to CSP', () => {
    const headers = new Headers();
    applySecurityHeaders(headers, { allow17Track: true });

    const csp = headers.get('Content-Security-Policy') ?? '';
    expect(csp).toContain('https://www.17track.net');
    expect(csp).toContain("frame-ancestors 'none'");
  });
});
