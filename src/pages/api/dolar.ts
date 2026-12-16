import type { APIRoute } from 'astro';
import { fetchAllDollarRates } from '@/lib/dolar/rates';

const CACHE_CONTROL_OK =
  'public, max-age=60, s-maxage=300, stale-while-revalidate=600';

function getDefaultEdgeCache(): Cache | null {
  try {
    const storage = globalThis.caches as unknown as { default?: Cache } | undefined;
    return storage?.default ?? null;
  } catch {
    return null;
  }
}

export const GET: APIRoute = async ({ request, url, locals }) => {
  const cache = getDefaultEdgeCache();
  const cacheKey = new Request(`${url.origin}/api/dolar`, { method: 'GET' });

  if (cache && request.headers.get('x-refresh') !== '1') {
    try {
      const cached = await cache.match(cacheKey);
      if (cached) {
        return cached;
      }
    } catch {
      // Ignore cache lookup issues and fetch fresh rates
    }
  }

  const result = await fetchAllDollarRates();

  if (result.rates.length === 0) {
    return new Response(
      JSON.stringify({
        error: 'No hay cotizaciones disponibles en este momento.',
        updatedAt: result.updatedAt,
        rates: [],
        partial: true,
      }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  const response = new Response(JSON.stringify(result), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': CACHE_CONTROL_OK,
    },
  });

  if (cache) {
    const cfCtx = (locals as { cfContext?: ExecutionContext }).cfContext;
    const putPromise = cache.put(cacheKey, response.clone()).catch(() => {});
    if (cfCtx?.waitUntil) {
      cfCtx.waitUntil(putPromise);
    } else {
      await putPromise;
    }
  }

  return response;
};
