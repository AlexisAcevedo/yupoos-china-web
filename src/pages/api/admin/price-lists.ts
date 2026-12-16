import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { vendorPriceLists, vendors } from '@/db/schema';
import {
  jsonError,
  jsonOk,
  jsonValidationError,
  readJsonBody,
  schedulePublicCachePurge,
} from '@/lib/api/admin-response';
import { idSchema, priceListInputSchema } from '@/lib/validation/admin-schemas';

export const POST: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = priceListInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError('Datos de lista inválidos.', parsed.error);
  }

  const db = getDb();
  const owner = await db
    .select({ slug: vendors.slug })
    .from(vendors)
    .where(eq(vendors.id, parsed.data.vendorId));
  if (!owner[0]) return jsonError('Vendedor no encontrado.', 404);

  const inserted = await db
    .insert(vendorPriceLists)
    .values({
      vendorId: parsed.data.vendorId,
      regionCode: parsed.data.regionCode,
      title: parsed.data.title,
      currency: parsed.data.currency,
      isPrimary: parsed.data.isPrimary,
      shippingSummary: JSON.stringify(parsed.data.shippingSummary),
      notes: parsed.data.notes,
      sortOrder: parsed.data.sortOrder,
    })
    .returning({ id: vendorPriceLists.id });

  await schedulePublicCachePurge(url.origin, locals, [owner[0].slug]);
  return jsonOk({ ok: true, id: inserted[0]?.id }, 201);
};

export const PUT: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = priceListInputSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return jsonError('Datos o ID de lista inválidos.', 400);
  }

  const db = getDb();
  const owner = await db
    .select({ slug: vendors.slug })
    .from(vendors)
    .where(eq(vendors.id, parsed.data.vendorId));
  if (!owner[0]) return jsonError('Vendedor no encontrado.', 404);

  await db
    .update(vendorPriceLists)
    .set({
      regionCode: parsed.data.regionCode,
      title: parsed.data.title,
      currency: parsed.data.currency,
      isPrimary: parsed.data.isPrimary,
      shippingSummary: JSON.stringify(parsed.data.shippingSummary),
      notes: parsed.data.notes,
      sortOrder: parsed.data.sortOrder,
    })
    .where(eq(vendorPriceLists.id, parsed.data.id));

  await schedulePublicCachePurge(url.origin, locals, [owner[0].slug]);
  return jsonOk({ ok: true, id: parsed.data.id });
};

export const DELETE: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  const parsed = idSchema.safeParse(body);
  if (!parsed.success) return jsonError('ID de lista inválido.', 400);

  const db = getDb();
  const existing = await db
    .select({ vendorId: vendorPriceLists.vendorId })
    .from(vendorPriceLists)
    .where(eq(vendorPriceLists.id, parsed.data.id));
  if (!existing[0]) return jsonError('Lista no encontrada.', 404);

  const owner = await db
    .select({ slug: vendors.slug })
    .from(vendors)
    .where(eq(vendors.id, existing[0].vendorId));

  await db.delete(vendorPriceLists).where(eq(vendorPriceLists.id, parsed.data.id));
  await schedulePublicCachePurge(
    url.origin,
    locals,
    owner[0] ? [owner[0].slug] : []
  );
  return jsonOk({ ok: true, id: parsed.data.id });
};
