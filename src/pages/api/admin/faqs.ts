import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { faqs } from '@/db/schema';
import {
  jsonError,
  jsonOk,
  jsonValidationError,
  readJsonBody,
  schedulePublicCachePurge,
} from '@/lib/api/admin-response';
import { faqInputSchema, idSchema } from '@/lib/validation/admin-schemas';

export const POST: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = faqInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError('Datos de pregunta inválidos.', parsed.error);
  }

  const db = getDb();
  const inserted = await db
    .insert(faqs)
    .values({
      question: parsed.data.question,
      answer: parsed.data.answer,
      category: parsed.data.category,
      sortOrder: parsed.data.sortOrder,
      isPublished: parsed.data.isPublished,
    })
    .returning({ id: faqs.id });

  await schedulePublicCachePurge(url.origin, locals);
  return jsonOk({ ok: true, id: inserted[0]?.id }, 201);
};

export const PUT: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  if (!body) return jsonError('Cuerpo JSON inválido.', 400);

  const parsed = faqInputSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return jsonError('Datos o ID de pregunta inválidos.', 400);
  }

  const db = getDb();
  const existing = await db
    .select({ id: faqs.id })
    .from(faqs)
    .where(eq(faqs.id, parsed.data.id));
  if (!existing[0]) return jsonError('Pregunta no encontrada.', 404);

  await db
    .update(faqs)
    .set({
      question: parsed.data.question,
      answer: parsed.data.answer,
      category: parsed.data.category,
      sortOrder: parsed.data.sortOrder,
      isPublished: parsed.data.isPublished,
    })
    .where(eq(faqs.id, parsed.data.id));

  await schedulePublicCachePurge(url.origin, locals);
  return jsonOk({ ok: true, id: parsed.data.id });
};

export const DELETE: APIRoute = async ({ request, url, locals }) => {
  const body = await readJsonBody(request);
  const parsed = idSchema.safeParse(body);
  if (!parsed.success) return jsonError('ID de pregunta inválido.', 400);

  const db = getDb();
  await db.delete(faqs).where(eq(faqs.id, parsed.data.id));
  await schedulePublicCachePurge(url.origin, locals);
  return jsonOk({ ok: true, id: parsed.data.id });
};
