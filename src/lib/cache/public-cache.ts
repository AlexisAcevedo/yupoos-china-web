export const PUBLIC_PAGE_CACHE_CONTROL =
  'public, max-age=0, s-maxage=60, stale-while-revalidate=300';

export function applyPublicPageCacheHeaders(headers: Headers): void {
  headers.set('Cache-Control', PUBLIC_PAGE_CACHE_CONTROL);
}

export async function purgePublicCaches(
  origin: string,
  vendorSlugs: string[] = []
): Promise<void> {
  let cache: Cache | undefined;
  try {
    const storage = globalThis.caches as unknown as { default?: Cache } | undefined;
    cache = storage?.default;
  } catch {
    return;
  }
  if (!cache) return;

  const paths = ['/', '/dudas', ...vendorSlugs.map((slug) => `/vendedores/${slug}`)];
  await Promise.allSettled(
    paths.map((path) => cache!.delete(new Request(`${origin}${path}`, { method: 'GET' })))
  );
}
