import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

export interface AdminAuthEnv {
  CF_ACCESS_TEAM_DOMAIN?: unknown;
  CF_ACCESS_AUD?: unknown;
  ADMIN_ALLOWED_EMAIL?: unknown;
  ADMIN_DEV_BYPASS?: unknown;
}

export type AdminAuthResult =
  | {
      ok: true;
      email: string;
      mode: 'cloudflare-access' | 'dev-bypass';
    }
  | {
      ok: false;
      status: 401 | 403 | 503;
      message: string;
    };

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function getRemoteJwks(teamDomain: string): ReturnType<typeof createRemoteJWKSet> {
  const cached = jwksCache.get(teamDomain);
  if (cached) return cached;
  const jwks = createRemoteJWKSet(new URL(`${teamDomain}/cdn-cgi/access/certs`));
  jwksCache.set(teamDomain, jwks);
  return jwks;
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function timingSafeEqualString(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const bytesA = encoder.encode(a);
  const bytesB = encoder.encode(b);
  const maxLen = Math.max(bytesA.length, bytesB.length);
  let diff = bytesA.length ^ bytesB.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0);
  }
  return diff === 0;
}

function extractAccessJwt(request: Request): string | null {
  const headerToken = request.headers.get('Cf-Access-Jwt-Assertion')?.trim();
  if (headerToken) return headerToken;

  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const name = part.slice(0, eqIndex).trim();
    if (name === 'CF_Authorization') {
      const value = part.slice(eqIndex + 1).trim();
      return value || null;
    }
  }
  return null;
}

function isLocalDevelopmentRequest(request: Request): boolean {
  if (request.headers.get('cf-ray')) return false;
  let parsed: URL;
  try {
    parsed = new URL(request.url);
  } catch {
    return false;
  }
  return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
}

export function isAdminPath(pathname: string): boolean {
  return (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/api/admin' ||
    pathname.startsWith('/api/admin/')
  );
}

export async function verifyAdminRequest(
  request: Request,
  envVars: AdminAuthEnv,
  options: { jwksOverride?: JWTVerifyGetKey } = {}
): Promise<AdminAuthResult> {
  const devBypassEnabled = asNonEmptyString(envVars.ADMIN_DEV_BYPASS) === 'true';
  const allowedEmail = asNonEmptyString(envVars.ADMIN_ALLOWED_EMAIL);

  if (devBypassEnabled && isLocalDevelopmentRequest(request)) {
    return {
      ok: true,
      email: allowedEmail ?? 'local-admin@localhost',
      mode: 'dev-bypass',
    };
  }

  const rawTeamDomain = asNonEmptyString(envVars.CF_ACCESS_TEAM_DOMAIN);
  const audience = asNonEmptyString(envVars.CF_ACCESS_AUD);

  if (!rawTeamDomain || !audience || !allowedEmail) {
    return {
      ok: false,
      status: 503,
      message: 'Cloudflare Access no está configurado para el panel de administración.',
    };
  }

  const teamDomain = rawTeamDomain.replace(/\/+$/, '');
  const token = extractAccessJwt(request);

  if (!token) {
    return {
      ok: false,
      status: 401,
      message: 'Autenticación requerida mediante Cloudflare Access.',
    };
  }

  try {
    const jwks = options.jwksOverride ?? getRemoteJwks(teamDomain);
    const { payload } = await jwtVerify(token, jwks, {
      algorithms: ['RS256'],
      issuer: teamDomain,
      audience,
    });

    const tokenEmail = asNonEmptyString(payload.email);
    if (
      !tokenEmail ||
      !timingSafeEqualString(tokenEmail.toLowerCase(), allowedEmail.toLowerCase())
    ) {
      return {
        ok: false,
        status: 403,
        message: 'El usuario autenticado no está autorizado para administrar este sitio.',
      };
    }

    return {
      ok: true,
      email: tokenEmail,
      mode: 'cloudflare-access',
    };
  } catch {
    return {
      ok: false,
      status: 403,
      message: 'Token de Cloudflare Access inválido o expirado.',
    };
  }
}
