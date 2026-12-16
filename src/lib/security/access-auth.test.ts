import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
} from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { isAdminPath, verifyAdminRequest } from './access-auth';

const TEAM_DOMAIN = 'https://camisetas-test.cloudflareaccess.com';
const AUD = 'test-aud-tag-123';
const ALLOWED_EMAIL = 'Admin@Example.com';

let privateKey: CryptoKey;
let localJwks: ReturnType<typeof createLocalJWKSet>;

beforeAll(async () => {
  const pair = await generateKeyPair('RS256');
  privateKey = pair.privateKey;
  const publicJwk = await exportJWK(pair.publicKey);
  publicJwk.kid = 'test-key-1';
  publicJwk.alg = 'RS256';
  publicJwk.use = 'sig';
  localJwks = createLocalJWKSet({ keys: [publicJwk] });
});

async function signAccessToken(overrides: {
  email?: string;
  aud?: string;
  iss?: string;
  expiresIn?: string;
} = {}) {
  return new SignJWT({ email: overrides.email ?? 'admin@example.com' })
    .setProtectedHeader({ alg: 'RS256', kid: 'test-key-1' })
    .setIssuer(overrides.iss ?? TEAM_DOMAIN)
    .setAudience(overrides.aud ?? AUD)
    .setIssuedAt()
    .setExpirationTime(overrides.expiresIn ?? '10m')
    .sign(privateKey);
}

describe('isAdminPath', () => {
  it('identifies admin UI and admin API paths', () => {
    expect(isAdminPath('/admin')).toBe(true);
    expect(isAdminPath('/admin/')).toBe(true);
    expect(isAdminPath('/admin/vendedores/1')).toBe(true);
    expect(isAdminPath('/api/admin/vendors')).toBe(true);
    expect(isAdminPath('/')).toBe(false);
    expect(isAdminPath('/api/dolar')).toBe(false);
    expect(isAdminPath('/vendedores/eric')).toBe(false);
  });
});

describe('verifyAdminRequest', () => {
  it('fails closed with 503 when Access env vars are missing and dev bypass is off', async () => {
    const req = new Request('https://camisetas.example.com/admin');
    const res = await verifyAdminRequest(req, {});
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(503);
  });

  it('rejects missing JWT with 401 when Access is configured', async () => {
    const req = new Request('https://camisetas.example.com/admin');
    const res = await verifyAdminRequest(
      req,
      {
        CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
        CF_ACCESS_AUD: AUD,
        ADMIN_ALLOWED_EMAIL: ALLOWED_EMAIL,
      },
      { jwksOverride: localJwks }
    );
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(401);
  });

  it('accepts valid RS256 JWT in Cf-Access-Jwt-Assertion header (case-insensitive email)', async () => {
    const token = await signAccessToken({ email: 'admin@example.com' });
    const req = new Request('https://camisetas.example.com/admin', {
      headers: { 'Cf-Access-Jwt-Assertion': token },
    });

    const res = await verifyAdminRequest(
      req,
      {
        CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
        CF_ACCESS_AUD: AUD,
        ADMIN_ALLOWED_EMAIL: ALLOWED_EMAIL,
      },
      { jwksOverride: localJwks }
    );

    expect(res).toEqual({
      ok: true,
      email: 'admin@example.com',
      mode: 'cloudflare-access',
    });
  });

  it('accepts valid RS256 JWT via CF_Authorization cookie fallback', async () => {
    const token = await signAccessToken({ email: 'ADMIN@example.com' });
    const req = new Request('https://camisetas.example.com/api/admin/vendors', {
      headers: { Cookie: `foo=bar; CF_Authorization=${token}; other=1` },
    });

    const res = await verifyAdminRequest(
      req,
      {
        CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
        CF_ACCESS_AUD: AUD,
        ADMIN_ALLOWED_EMAIL: ALLOWED_EMAIL,
      },
      { jwksOverride: localJwks }
    );

    expect(res.ok).toBe(true);
    if (res.ok) expect(res.mode).toBe('cloudflare-access');
  });

  it('rejects valid JWT whose email does not match ADMIN_ALLOWED_EMAIL with 403', async () => {
    const token = await signAccessToken({ email: 'intruder@example.com' });
    const req = new Request('https://camisetas.example.com/admin', {
      headers: { 'Cf-Access-Jwt-Assertion': token },
    });

    const res = await verifyAdminRequest(
      req,
      {
        CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
        CF_ACCESS_AUD: AUD,
        ADMIN_ALLOWED_EMAIL: ALLOWED_EMAIL,
      },
      { jwksOverride: localJwks }
    );

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(403);
  });

  it('rejects JWT with wrong audience, wrong issuer, expired exp, or tampered signature', async () => {
    const wrongAud = await signAccessToken({ aud: 'other-aud' });
    const wrongIss = await signAccessToken({ iss: 'https://evil.cloudflareaccess.com' });
    const expired = await signAccessToken({ expiresIn: '-1m' });
    const tampered = `${wrongAud.slice(0, -4)}AAAA`;

    for (const token of [wrongAud, wrongIss, expired, tampered]) {
      const req = new Request('https://camisetas.example.com/admin', {
        headers: { 'Cf-Access-Jwt-Assertion': token },
      });
      const res = await verifyAdminRequest(
        req,
        {
          CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
          CF_ACCESS_AUD: AUD,
          ADMIN_ALLOWED_EMAIL: ALLOWED_EMAIL,
        },
        { jwksOverride: localJwks }
      );
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.status).toBe(403);
    }
  });

  it('allows dev bypass ONLY on localhost/127.0.0.1 without cf-ray when ADMIN_DEV_BYPASS=true', async () => {
    const localReq = new Request('http://localhost:4321/admin');
    const localRes = await verifyAdminRequest(localReq, {
      ADMIN_DEV_BYPASS: 'true',
      ADMIN_ALLOWED_EMAIL: 'owner@local.test',
    });
    expect(localRes).toEqual({
      ok: true,
      email: 'owner@local.test',
      mode: 'dev-bypass',
    });

    const loopbackReq = new Request('http://127.0.0.1:4321/admin');
    const loopbackRes = await verifyAdminRequest(loopbackReq, {
      ADMIN_DEV_BYPASS: 'true',
    });
    expect(loopbackRes.ok).toBe(true);
    if (loopbackRes.ok) expect(loopbackRes.mode).toBe('dev-bypass');
  });

  it('rejects dev bypass on non-local hostnames or when cf-ray header is present', async () => {
    const prodHostReq = new Request('https://camisetas.example.com/admin');
    const prodHostRes = await verifyAdminRequest(prodHostReq, {
      ADMIN_DEV_BYPASS: 'true',
    });
    expect(prodHostRes.ok).toBe(false);

    const cfRayReq = new Request('http://localhost:4321/admin', {
      headers: { 'cf-ray': '8abc1234-EZE' },
    });
    const cfRayRes = await verifyAdminRequest(cfRayReq, {
      ADMIN_DEV_BYPASS: 'true',
    });
    expect(cfRayRes.ok).toBe(false);
  });
});
