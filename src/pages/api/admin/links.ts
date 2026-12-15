import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { vendorLinks, vendors } from '@/db/schema';
import {
  jsonError,
  jsonOk,
  jsonValidationError,
  readJsonBody,
  schedulePublicCachePurge,
} from '@/lib/api/admin-response';
import { idSchema, vendorLinkInputSchema } from '@/lib/validation/admin-schemas';

export const POST: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = vendorLinkInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError('Enlace inválido.', parsed.error);
  }

  const db = getDb();
  const owner = await db
    .select({ slug: vendors.slug })
    .from(vendors)
    .where(eq(vendors.id, parsed.data.vendorId));
  if (!owner[0]) return jsonError('Vendedor no encontrado.', 404);

  const inserted = await db
    .insert(vendorLinks)
    .values(parsed.data)
    .returning({ id: vendorLinks.id });

  await schedulePublicCachePurge(url.origin, locals, [owner[0].slug]);
  return jsonOk({ ok: true, id: inserted[0]?.id }, 201);
};

export const DELETE: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  const parsed = idSchema.safeParse(body);
  if (!parsed.success) return jsonError('ID de enlace inválido.', 400);

  const db = getDb();
  const existing = await db
    .select({ vendorId: vendorLinks.vendorId })
    .from(vendorLinks)
    .where(eq(vendorLinks.id, parsed.data.id));
  if (!existing[0]) return jsonError('Enlace no encontrado.', 404);

  const owner = await db
    .select({ slug: vendors.slug })
    .from(vendors)
    .where(eq(vendors.id, existing[0].vendorId));

  await db.delete(vendorLinks).where(eq(vendorLinks.id, parsed.data.id));
  await schedulePublicCachePurge(
    url.origin,
    locals,
    owner[0] ? [owner[0].slug] : []
  );
  return jsonOk({ ok: true, id: parsed.data.id });
};
