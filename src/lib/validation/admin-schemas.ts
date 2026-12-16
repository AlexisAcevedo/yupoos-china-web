import { z } from 'zod';
import { parsePriceString } from '@/db/seed-transform';
import { sanitizeExternalUrl } from '@/lib/security/url';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function optionalTrimmedString(maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength)
    .optional()
    .nullable()
    .transform((val) => {
      if (!val) return null;
      const trimmed = val.trim();
      return trimmed.length > 0 ? trimmed : null;
    });
}

export const idSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const vendorInputSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(SLUG_REGEX, 'El slug debe contener solo minúsculas, números y guiones.'),
  name: z.string().trim().min(1).max(120),
  isActive: z.boolean().default(true),
  shipsToArgentina: z.boolean().default(true),
  hasFreeShipping: z.boolean().default(false),
  specialShippingBadge: optionalTrimmedString(80),
  specialShippingDetails: optionalTrimmedString(1000),
  notes: optionalTrimmedString(2000),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const vendorReorderSchema = z.object({
  orderedIds: z
    .array(z.coerce.number().int().positive())
    .min(1)
    .max(500)
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'La lista de vendedores contiene IDs duplicados.',
    }),
});

export const vendorLinkInputSchema = z.object({
  vendorId: z.coerce.number().int().positive(),
  kind: z.enum(['whatsapp', 'telegram', 'catalog', 'extra_catalog']),
  label: z.string().trim().min(1).max(120),
  url: z
    .string()
    .trim()
    .max(500)
    .transform((val, ctx) => {
      const safe = sanitizeExternalUrl(val);
      if (!safe) {
        ctx.addIssue({
          code: 'custom',
          message: 'La URL debe ser HTTPS válida sin credenciales incrustadas.',
        });
        return z.NEVER;
      }
      return safe;
    }),
  accessPassword: optionalTrimmedString(80),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const catalogProductInputSchema = z
  .object({
    id: z.coerce.number().int().positive().optional(),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(60)
      .regex(/^[a-z0-9]+(?:[_-][a-z0-9]+)*$/, 'Slug inválido.'),
    name: z.string().trim().min(1).max(120),
    category: z.enum([
      'jerseys',
      'shorts',
      'kits',
      'outerwear',
      'other_sports',
      'extras',
    ]),
    aliasesText: z.string().max(1000).optional().default(''),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  })
  .transform(({ aliasesText, ...rest }) => {
    const seen = new Set<string>();
    const aliases: string[] = [];
    for (const part of aliasesText.split(',')) {
      const trimmed = part.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        aliases.push(trimmed);
      }
    }
    return { ...rest, aliases };
  });

export const priceListInputSchema = z
  .object({
    id: z.coerce.number().int().positive().optional(),
    vendorId: z.coerce.number().int().positive(),
    regionCode: z.enum(['global', 'ar', 'latam', 'es', 'eu_us', 'co_pe']),
    title: z.string().trim().min(1).max(140),
    currency: z.string().trim().min(1).max(10).default('USD'),
    isPrimary: z.boolean().default(false),
    shippingSummaryText: z.string().max(2000).optional().default(''),
    notes: optionalTrimmedString(1000),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  })
  .transform(({ shippingSummaryText, ...rest }) => {
    const shippingSummary = shippingSummaryText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    return { ...rest, shippingSummary };
  });

export const priceItemInputSchema = z
  .object({
    id: z.coerce.number().int().positive().optional(),
    priceListId: z.coerce.number().int().positive(),
    catalogItemId: z
      .union([z.coerce.number().int().positive(), z.literal(''), z.null()])
      .optional()
      .transform((val) => (typeof val === 'number' && val > 0 ? val : null)),
    customLabel: optionalTrimmedString(120),
    displayPrice: z.string().trim().min(1).max(80),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  })
  .superRefine((data, ctx) => {
    if (!data.catalogItemId && !data.customLabel) {
      ctx.addIssue({
        code: 'custom',
        message: 'Seleccione un producto estándar o ingrese un nombre personalizado.',
      });
    }
  })
  .transform((data) => {
    const parsed = parsePriceString(data.displayPrice);
    return {
      id: data.id,
      priceListId: data.priceListId,
      catalogItemId: data.catalogItemId,
      customLabel: data.customLabel,
      valueType: parsed.valueType,
      amountMin: parsed.amountMin,
      amountMax: parsed.amountMax,
      displayPrice: parsed.displayPrice,
      sortOrder: data.sortOrder,
    };
  });

export const faqInputSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  question: z.string().trim().min(3).max(300),
  answer: z.string().trim().min(3).max(4000),
  category: z
    .enum(['general', 'envios', 'productos', 'pagos', 'legal'])
    .default('general'),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isPublished: z.boolean().default(true),
});
