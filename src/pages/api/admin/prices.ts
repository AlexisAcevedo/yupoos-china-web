import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { vendorPriceLists, vendorPrices, vendors } from '@/db/schema';
import {
  jsonError,
  jsonOk,
  jsonValidationError,
  readJsonBody,
  schedulePublicCachePurge,
} from '@/lib/api/admin-response';
import { idSchema, priceItemInputSchema } from '@/lib/validation/admin-schemas';

async function resolveSlugForPriceList(
  priceListId: number
): Promise<string | null> {
  const db = getDb();
  const listRows = await db
    .select({ vendorId: vendorPriceLists.vendorId })
    .from(vendorPriceLists)
    .where(eq(vendorPriceLists.id, priceListId));
  if (!listRows[0]) return null;
  const vendorRows = await db
    .select({ slug: vendors.slug })
    .from(vendors)
    .where(eq(vendors.id, listRows[0].vendorId));
  return vendorRows[0]?.slug ?? null;
}

export const POST: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = priceItemInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError('Datos de precio inválidos.', parsed.error);
  }

  const vendorSlug = await resolveSlugForPriceList(parsed.data.priceListId);
  if (!vendorSlug) return jsonError('Lista de precios no encontrada.', 404);

  const db = getDb();
  const inserted = await db
    .insert(vendorPrices)
    .values({
      priceListId: parsed.data.priceListId,
      catalogItemId: parsed.data.catalogItemId,
      customLabel: parsed.data.customLabel,
      valueType: parsed.data.valueType,
      amountMin: parsed.data.amountMin,
      amountMax: parsed.data.amountMax,
      displayPrice: parsed.data.displayPrice,
      sortOrder: parsed.data.sortOrder,
    })
    .returning({ id: vendorPrices.id });

  await schedulePublicCachePurge(url.origin, locals, [vendorSlug]);
  return jsonOk({ ok: true, id: inserted[0]?.id }, 201);
};

export const PUT: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = priceItemInputSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return jsonError('Datos o ID de precio inválidos.', 400);
  }

  const vendorSlug = await resolveSlugForPriceList(parsed.data.priceListId);
  if (!vendorSlug) return jsonError('Lista de precios no encontrada.', 404);

  const db = getDb();
  await db
    .update(vendorPrices)
    .set({
      catalogItemId: parsed.data.catalogItemId,
      customLabel: parsed.data.customLabel,
      valueType: parsed.data.valueType,
      amountMin: parsed.data.amountMin,
      amountMax: parsed.data.amountMax,
      displayPrice: parsed.data.displayPrice,
      sortOrder: parsed.data.sortOrder,
    })
    .where(eq(vendorPrices.id, parsed.data.id));

  await schedulePublicCachePurge(url.origin, locals, [vendorSlug]);
  return jsonOk({ ok: true, id: parsed.data.id });
};

export const DELETE: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  const parsed = idSchema.safeParse(body);
  if (!parsed.success) return jsonError('ID de precio inválido.', 400);

  const db = getDb();
  const existing = await db
    .select({ priceListId: vendorPrices.priceListId })
    .from(vendorPrices)
    .where(eq(vendorPrices.id, parsed.data.id));
  if (!existing[0]) return jsonError('Ítem de precio no encontrado.', 404);

  const vendorSlug = await resolveSlugForPriceList(existing[0].priceListId);
  await db.delete(vendorPrices).where(eq(vendorPrices.id, parsed.data.id));
  await schedulePublicCachePurge(
    url.origin,
    locals,
    vendorSlug ? [vendorSlug] : []
  );
  return jsonOk({ ok: true, id: parsed.data.id });
};
