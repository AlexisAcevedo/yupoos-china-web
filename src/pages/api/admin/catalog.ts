import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { productCatalog } from '@/db/schema';
import {
  isUniqueConstraintError,
  jsonError,
  jsonOk,
  jsonValidationError,
  readJsonBody,
  schedulePublicCachePurge,
} from '@/lib/api/admin-response';
import {
  catalogProductInputSchema,
  idSchema,
} from '@/lib/validation/admin-schemas';

export const POST: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = catalogProductInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError('Datos de producto inválidos.', parsed.error);
  }

  const db = getDb();
  try {
    const inserted = await db
      .insert(productCatalog)
      .values({
        slug: parsed.data.slug,
        name: parsed.data.name,
        category: parsed.data.category,
        aliases: JSON.stringify(parsed.data.aliases),
        sortOrder: parsed.data.sortOrder,
      })
      .returning({ id: productCatalog.id });

    await schedulePublicCachePurge(url.origin, locals);
    return jsonOk({ ok: true, id: inserted[0]?.id }, 201);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return jsonError('Ya existe un producto estándar con ese slug.', 409);
    }
    console.error(JSON.stringify({ message: 'catalog create failed', error: String(err) }));
    return jsonError('Error interno al crear producto.', 500);
  }
};

export const PUT: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = catalogProductInputSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return jsonError('Datos o ID de producto inválidos.', 400);
  }

  const db = getDb();
  try {
    const existing = await db
      .select({ id: productCatalog.id })
      .from(productCatalog)
      .where(eq(productCatalog.id, parsed.data.id));
    if (!existing[0]) return jsonError('Producto no encontrado.', 404);

    await db
      .update(productCatalog)
      .set({
        slug: parsed.data.slug,
        name: parsed.data.name,
        category: parsed.data.category,
        aliases: JSON.stringify(parsed.data.aliases),
        sortOrder: parsed.data.sortOrder,
      })
      .where(eq(productCatalog.id, parsed.data.id));

    await schedulePublicCachePurge(url.origin, locals);
    return jsonOk({ ok: true, id: parsed.data.id });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return jsonError('Ya existe otro producto con ese slug.', 409);
    }
    console.error(JSON.stringify({ message: 'catalog update failed', error: String(err) }));
    return jsonError('Error interno al actualizar producto.', 500);
  }
};

export const DELETE: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  const parsed = idSchema.safeParse(body);
  if (!parsed.success) return jsonError('ID de producto inválido.', 400);

  const db = getDb();
  await db.delete(productCatalog).where(eq(productCatalog.id, parsed.data.id));
  await schedulePublicCachePurge(url.origin, locals);
  return jsonOk({ ok: true, id: parsed.data.id });
};
