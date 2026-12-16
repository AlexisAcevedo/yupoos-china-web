const CATALOG_HTTP_UPGRADE_SUFFIX = '.x.yupoo.com';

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
 * Upgrades legacy plain-HTTP Yupoo catalog links (`http://*.x.yupoo.com/...`) to HTTPS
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
