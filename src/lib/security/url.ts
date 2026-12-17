const CATALOG_HTTP_UPGRADE_SUFFIX = '.x.yupoo.com';
const LEGACY_YUPOO_MIRROR_HOST = 'x.zhidian-inc.cn';
const LEGACY_YUPOO_MIRROR_SUFFIX = '.x.zhidian-inc.cn';

function normalizeLegacyYupooHost(parsed: URL): void {
  const lowerHost = parsed.hostname.toLowerCase();
  if (lowerHost === LEGACY_YUPOO_MIRROR_HOST) {
    parsed.hostname = 'x.yupoo.com';
  } else if (lowerHost.endsWith(LEGACY_YUPOO_MIRROR_SUFFIX)) {
    const prefix = parsed.hostname.slice(0, -LEGACY_YUPOO_MIRROR_SUFFIX.length);
    parsed.hostname = `${prefix}${CATALOG_HTTP_UPGRADE_SUFFIX}`;
  }
}

/**
 * Validates that an untrusted external URL uses HTTPS and contains no embedded credentials.
 * Returns the normalized URL string or null when invalid or unsafe.
 */
export function sanitizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;

  return parsed.toString();
}

/**
 * Validates an HTTPS external URL and rewrites legacy `.x.zhidian-inc.cn` mirror hosts
 * to `.x.yupoo.com` (or `x.zhidian-inc.cn` to `x.yupoo.com`).
 */
export function normalizeCatalogUrl(raw: string): string | null {
  const safe = sanitizeExternalUrl(raw);
  if (!safe) return null;

  const parsed = new URL(safe);
  normalizeLegacyYupooHost(parsed);
  return parsed.toString();
}

/**
 * Upgrades legacy plain-HTTP Yupoo catalog links (`http://*.x.yupoo.com/...`) to HTTPS
 * and rewrites legacy `.x.zhidian-inc.cn` mirror hosts to `.x.yupoo.com`,
 * while rejecting arbitrary non-HTTPS URLs.
 */
export function upgradeKnownCatalogHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.username || parsed.password) return null;

  normalizeLegacyYupooHost(parsed);

  if (parsed.protocol === 'https:') {
    return parsed.toString();
  }

  if (
    parsed.protocol === 'http:' &&
    (parsed.hostname === 'x.yupoo.com' ||
      parsed.hostname.endsWith(CATALOG_HTTP_UPGRADE_SUFFIX))
  ) {
    parsed.protocol = 'https:';
    return parsed.toString();
  }

  return null;
}
