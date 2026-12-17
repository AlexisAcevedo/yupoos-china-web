import { describe, expect, it } from 'vitest';
import {
  catalogProductInputSchema,
  faqInputSchema,
  priceItemInputSchema,
  priceListInputSchema,
  vendorInputSchema,
  vendorLinkInputSchema,
  vendorReorderSchema,
} from './admin-schemas';

describe('vendorInputSchema', () => {
  it('accepts valid vendor metadata and rejects invalid slugs', () => {
    const ok = vendorInputSchema.safeParse({
      slug: 'nuevo-vendedor-1',
      name: 'Nuevo Vendedor',
      isActive: true,
      shipsToArgentina: true,
      hasFreeShipping: false,
      specialShippingBadge: 'Courier especial',
      specialShippingDetails: 'Envío por kilo.',
      notes: 'Notas',
      sortOrder: 14,
    });
    expect(ok.success).toBe(true);

    const bad = vendorInputSchema.safeParse({
      slug: 'Invalido Con Espacios!',
      name: 'X',
    });
    expect(bad.success).toBe(false);
  });
});

describe('vendorLinkInputSchema', () => {
  it('accepts https links and rejects http, javascript, and data URLs', () => {
    const ok = vendorLinkInputSchema.safeParse({
      vendorId: 1,
      kind: 'catalog',
      label: 'Fan 3',
      url: 'https://bomandi.x.yupoo.com/albums',
      accessPassword: 'bmd56789',
      sortOrder: 1,
    });
    expect(ok.success).toBe(true);

    for (const badUrl of [
      'http://bomandi.x.yupoo.com/albums',
      'javascript:alert(1)',
      'data:text/html,<script>1</script>',
    ]) {
      const bad = vendorLinkInputSchema.safeParse({
        vendorId: 1,
        kind: 'catalog',
        label: 'Test',
        url: badUrl,
      });
      expect(bad.success).toBe(false);
    }
  });

  it('normalizes legacy .x.zhidian-inc.cn catalog URLs to .x.yupoo.com', () => {
    const parsed = vendorLinkInputSchema.parse({
      vendorId: 1,
      kind: 'catalog',
      label: 'Catálogo',
      url: 'https://maiyuyan.x.zhidian-inc.cn/',
      sortOrder: 1,
    });
    expect(parsed.url).toBe('https://maiyuyan.x.yupoo.com/');
  });
});

describe('catalogProductInputSchema', () => {
  it('normalizes comma-separated aliases into a deduplicated string array', () => {
    const parsed = catalogProductInputSchema.parse({
      slug: 'windbreaker',
      name: 'Rompevientos / Windbreaker',
      category: 'outerwear',
      aliasesText: 'rompevientos, windbreaker, rompevientos, campera ',
      sortOrder: 17,
    });
    expect(parsed.aliases).toEqual(['rompevientos', 'windbreaker', 'campera']);
  });
});

describe('priceListInputSchema', () => {
  it('normalizes newline-separated shipping summary lines', () => {
    const parsed = priceListInputSchema.parse({
      vendorId: 1,
      regionCode: 'ar',
      title: 'Precios Argentina',
      currency: 'USD',
      isPrimary: false,
      shippingSummaryText: '1 pieza: 5$\n\n4 piezas: Gratis\n',
      notes: '',
      sortOrder: 2,
    });
    expect(parsed.shippingSummary).toEqual(['1 pieza: 5$', '4 piezas: Gratis']);
    expect(parsed.notes).toBeNull();
  });
});

describe('priceItemInputSchema', () => {
  it('requires catalogItemId or customLabel and parses displayPrice', () => {
    const empty = priceItemInputSchema.safeParse({
      priceListId: 1,
      displayPrice: '11$',
    });
    expect(empty.success).toBe(false);

    const parsed = priceItemInputSchema.parse({
      priceListId: 1,
      catalogItemId: 2,
      customLabel: '',
      displayPrice: '10$–12$',
      sortOrder: 1,
    });
    expect(parsed.valueType).toBe('range');
    expect(parsed.amountMin).toBe(10);
    expect(parsed.amountMax).toBe(12);
    expect(parsed.customLabel).toBeNull();
  });
});

describe('faqInputSchema', () => {
  it('validates FAQ fields', () => {
    const parsed = faqInputSchema.parse({
      question: '¿Cómo se paga?',
      answer: 'Por PayPal o tarjeta.',
      category: 'pagos',
      sortOrder: 16,
      isPublished: true,
    });
    expect(parsed.isPublished).toBe(true);
  });
});

describe('vendorReorderSchema', () => {
  it('accepts valid positive ID lists and coerces numeric strings', () => {
    const parsed = vendorReorderSchema.parse({ orderedIds: ['3', 1, '2'] });
    expect(parsed.orderedIds).toEqual([3, 1, 2]);
  });

  it('rejects empty lists, non-positive IDs, and duplicate IDs', () => {
    expect(vendorReorderSchema.safeParse({ orderedIds: [] }).success).toBe(false);
    expect(vendorReorderSchema.safeParse({ orderedIds: [1, 0, 2] }).success).toBe(false);
    expect(vendorReorderSchema.safeParse({ orderedIds: [1, 2, 1] }).success).toBe(false);
  });
});
