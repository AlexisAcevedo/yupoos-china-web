import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { vendorPriceLists, vendors } from '@/db/schema';
import {
  isUniqueConstraintError,
  jsonError,
  jsonOk,
  jsonValidationError,
  readJsonBody,
  schedulePublicCachePurge,
} from '@/lib/api/admin-response';
import { idSchema, vendorInputSchema, vendorReorderSchema } from '@/lib/validation/admin-schemas';

export const POST: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = vendorInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError('Datos de vendedor inválidos.', parsed.error);
  }

  const db = getDb();
  const now = new Date().toISOString().slice(0, 10);

  try {
    const inserted = await db
      .insert(vendors)
      .values({
        slug: parsed.data.slug,
        name: parsed.data.name,
        isActive: parsed.data.isActive,
        shipsToArgentina: parsed.data.shipsToArgentina,
        hasFreeShipping: parsed.data.hasFreeShipping,
        specialShippingBadge: parsed.data.specialShippingBadge,
        specialShippingDetails: parsed.data.specialShippingDetails,
        notes: parsed.data.notes,
        sortOrder: parsed.data.sortOrder,
        updatedAt: now,
      })
      .returning({ id: vendors.id, slug: vendors.slug });

    const created = inserted[0];
    if (!created) return jsonError('No se pudo crear el vendedor.', 500);

    await db.insert(vendorPriceLists).values({
      vendorId: created.id,
      regionCode: 'global',
      title: 'Precios',
      currency: 'USD',
      isPrimary: true,
      shippingSummary: '[]',
      notes: null,
      sortOrder: 1,
    });

    await schedulePublicCachePurge(url.origin, locals, [created.slug]);
    return jsonOk({ ok: true, id: created.id, slug: created.slug }, 201);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return jsonError('Ya existe un vendedor con ese slug.', 409);
    }
    console.error(JSON.stringify({ message: 'vendor create failed', error: String(err) }));
    return jsonError('Error interno al crear el vendedor.', 500);
  }
};

export const PUT: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = vendorInputSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return jsonError('Datos de vendedor o ID inválidos.', 400);
  }

  const db = getDb();
  const now = new Date().toISOString().slice(0, 10);

  try {
    const existing = await db
      .select({ slug: vendors.slug })
      .from(vendors)
      .where(eq(vendors.id, parsed.data.id));

    if (!existing[0]) return jsonError('Vendedor no encontrado.', 404);

    await db
      .update(vendors)
      .set({
        slug: parsed.data.slug,
        name: parsed.data.name,
        isActive: parsed.data.isActive,
        shipsToArgentina: parsed.data.shipsToArgentina,
        hasFreeShipping: parsed.data.hasFreeShipping,
        specialShippingBadge: parsed.data.specialShippingBadge,
        specialShippingDetails: parsed.data.specialShippingDetails,
        notes: parsed.data.notes,
        sortOrder: parsed.data.sortOrder,
        updatedAt: now,
      })
      .where(eq(vendors.id, parsed.data.id));

    await schedulePublicCachePurge(url.origin, locals, [
      existing[0].slug,
      parsed.data.slug,
    ]);
    return jsonOk({ ok: true, id: parsed.data.id });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return jsonError('Ya existe otro vendedor con ese slug.', 409);
    }
    console.error(JSON.stringify({ message: 'vendor update failed', error: String(err) }));
    return jsonError('Error interno al actualizar el vendedor.', 500);
  }
};

export const PATCH: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = vendorReorderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError('Orden de vendedores inválido.', parsed.error);
  }

  const db = getDb();
  const now = new Date().toISOString().slice(0, 10);

  try {
    const existingRows = await db.select({ id: vendors.id }).from(vendors);
    const existingIds = new Set(existingRows.map((row) => row.id));
    if (parsed.data.orderedIds.some((id) => !existingIds.has(id))) {
      return jsonError('Uno o más vendedores no existen.', 400);
    }

    const statements = parsed.data.orderedIds.map((id, idx) =>
      db
        .update(vendors)
        .set({ sortOrder: idx + 1, updatedAt: now })
        .where(eq(vendors.id, id))
    );
    const [firstStmt, ...restStmts] = statements;
    if (firstStmt) {
      await db.batch([firstStmt, ...restStmts]);
    }

    await schedulePublicCachePurge(url.origin, locals, []);
    return jsonOk({ ok: true, orderedIds: parsed.data.orderedIds });
  } catch (err) {
    console.error(JSON.stringify({ message: 'vendor reorder failed', error: String(err) }));
    return jsonError('Error interno al guardar el orden de vendedores.', 500);
  }
};

export const DELETE: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  const parsed = idSchema.safeParse(body);
  if (!parsed.success) return jsonError('ID de vendedor inválido.', 400);

  const db = getDb();
  const existing = await db
    .select({ slug: vendors.slug })
    .from(vendors)
    .where(eq(vendors.id, parsed.data.id));

  if (!existing[0]) return jsonError('Vendedor no encontrado.', 404);

  await db.delete(vendors).where(eq(vendors.id, parsed.data.id));
  await schedulePublicCachePurge(url.origin, locals, [existing[0].slug]);
  return jsonOk({ ok: true, id: parsed.data.id });
};
