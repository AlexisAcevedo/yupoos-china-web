import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildSeedDataset,
  CANONICAL_CATALOG,
  extractLabelAndPassword,
  generateSeedSql,
  mapRawItemToCatalog,
  parsePriceString,
} from './seed-transform';

describe('parsePriceString', () => {
  it('parses fixed prices across USD and EUR formats', () => {
    expect(parsePriceString('11$')).toEqual({
      valueType: 'fixed',
      amountMin: 11,
      amountMax: null,
      displayPrice: '11$',
    });
    expect(parsePriceString('10€')).toEqual({
      valueType: 'fixed',
      amountMin: 10,
      amountMax: null,
      displayPrice: '10€',
    });
    expect(parsePriceString('2.5€')).toEqual({
      valueType: 'fixed',
      amountMin: 2.5,
      amountMax: null,
      displayPrice: '2.5€',
    });
  });

  it('parses price ranges with en-dash, hyphen, or slash', () => {
    expect(parsePriceString('10$–12$')).toEqual({
      valueType: 'range',
      amountMin: 10,
      amountMax: 12,
      displayPrice: '10$–12$',
    });
    expect(parsePriceString('38$/40$')).toEqual({
      valueType: 'range',
      amountMin: 38,
      amountMax: 40,
      displayPrice: '38$/40$',
    });
    expect(parsePriceString('23€–30€')).toEqual({
      valueType: 'range',
      amountMin: 23,
      amountMax: 30,
      displayPrice: '23€–30€',
    });
  });

  it('parses surcharges including multi-tier surcharges and c/u suffixes', () => {
    expect(parsePriceString('+1$')).toEqual({
      valueType: 'surcharge',
      amountMin: 1,
      amountMax: null,
      displayPrice: '+1$',
    });
    expect(parsePriceString('+1$/+2$')).toEqual({
      valueType: 'surcharge',
      amountMin: 1,
      amountMax: 2,
      displayPrice: '+1$/+2$',
    });
    expect(parsePriceString('+1€ c/u')).toEqual({
      valueType: 'surcharge',
      amountMin: 1,
      amountMax: null,
      displayPrice: '+1€ c/u',
    });
    expect(parsePriceString('+1$/+2$/+3$')).toEqual({
      valueType: 'surcharge',
      amountMin: 1,
      amountMax: 3,
      displayPrice: '+1$/+2$/+3$',
    });
  });

  it('parses consult-based pricing', () => {
    expect(parsePriceString('Consultar con foto')).toEqual({
      valueType: 'consult',
      amountMin: null,
      amountMax: null,
      displayPrice: 'Consultar con foto',
    });
  });
});

describe('extractLabelAndPassword', () => {
  it('extracts password from labels containing the key emoji', () => {
    expect(extractLabelAndPassword('Fan 3 🔑 bmd56789')).toEqual({
      label: 'Fan 3',
      accessPassword: 'bmd56789',
    });
    expect(extractLabelAndPassword('Entrenamiento 2 🔑 2084888')).toEqual({
      label: 'Entrenamiento 2',
      accessPassword: '2084888',
    });
  });

  it('returns null accessPassword for regular labels', () => {
    expect(extractLabelAndPassword('Player 1')).toEqual({
      label: 'Player 1',
      accessPassword: null,
    });
  });
});

describe('CANONICAL_CATALOG and mapRawItemToCatalog', () => {
  it('appends f1 as catalog id 24 in other_sports without renumbering ids 1-23', () => {
    expect(CANONICAL_CATALOG).toHaveLength(24);
    expect(CANONICAL_CATALOG.slice(0, 23).map((item) => item.id)).toEqual(
      Array.from({ length: 23 }, (_, idx) => idx + 1)
    );
    expect(CANONICAL_CATALOG[23]).toMatchObject({
      id: 24,
      slug: 'f1',
      name: 'Fórmula 1 (F1)',
      category: 'other_sports',
      sortOrder: 24,
    });
  });

  it('maps F1 and GUI subvariants while preserving existing canonical mappings', () => {
    expect(mapRawItemToCatalog('F1')).toEqual({ catalogSlug: 'f1', customLabel: null });
    expect(mapRawItemToCatalog('F1 manga corta')).toEqual({
      catalogSlug: 'f1',
      customLabel: 'F1 manga corta',
    });
    expect(mapRawItemToCatalog('F1 short sleeve')).toEqual({
      catalogSlug: 'f1',
      customLabel: 'F1 short sleeve',
    });
    expect(mapRawItemToCatalog('Campera F1')).toEqual({
      catalogSlug: 'jacket',
      customLabel: 'Campera F1',
    });
    expect(mapRawItemToCatalog('F1 Jacket')).toEqual({
      catalogSlug: 'jacket',
      customLabel: 'F1 Jacket',
    });
    expect(mapRawItemToCatalog('Retro manga larga')).toEqual({
      catalogSlug: 'long_sleeve',
      customLabel: 'Retro manga larga',
    });
    expect(mapRawItemToCatalog('Rompevientos frente y espalda')).toEqual({
      catalogSlug: 'windbreaker',
      customLabel: 'Rompevientos frente y espalda',
    });
    expect(mapRawItemToCatalog('Pantalón entrenamiento')).toEqual({
      catalogSlug: 'pants',
      customLabel: 'Pantalón entrenamiento',
    });
    expect(mapRawItemToCatalog('Kit Entrenamiento manga corta')).toEqual({
      catalogSlug: 'training_kit',
      customLabel: 'Kit Entrenamiento manga corta',
    });
    expect(mapRawItemToCatalog('Kit Entrenamiento medio cierre')).toEqual({
      catalogSlug: 'training_kit',
      customLabel: 'Kit Entrenamiento medio cierre',
    });
    expect(mapRawItemToCatalog('Kit Entrenamiento manga larga')).toEqual({
      catalogSlug: 'training_kit',
      customLabel: 'Kit Entrenamiento manga larga',
    });
    expect(mapRawItemToCatalog('Rompevientos con capucha')).toEqual({
      catalogSlug: 'windbreaker',
      customLabel: 'Rompevientos con capucha',
    });
    expect(mapRawItemToCatalog('Kit Entrenamiento musculosa')).toEqual({
      catalogSlug: 'training_kit',
      customLabel: 'Kit Entrenamiento musculosa',
    });
    expect(mapRawItemToCatalog('Kit Entrenamiento cierre completo')).toEqual({
      catalogSlug: 'training_kit',
      customLabel: 'Kit Entrenamiento cierre completo',
    });
    expect(mapRawItemToCatalog('Buzo entrenamiento medio cierre (solo top)')).toEqual({
      catalogSlug: 'training_kit',
      customLabel: 'Buzo entrenamiento medio cierre (solo top)',
    });
    expect(mapRawItemToCatalog('Campera entrenamiento cierre completo (solo top)')).toEqual({
      catalogSlug: 'jacket',
      customLabel: 'Campera entrenamiento cierre completo (solo top)',
    });

    // Preserve existing mappings
    expect(mapRawItemToCatalog('Fan')).toEqual({ catalogSlug: 'fan', customLabel: null });
    expect(mapRawItemToCatalog('Rompevientos')).toEqual({
      catalogSlug: 'windbreaker',
      customLabel: null,
    });
    expect(mapRawItemToCatalog('Kit Entrenamiento')).toEqual({
      catalogSlug: 'training_kit',
      customLabel: null,
    });
    expect(mapRawItemToCatalog('NBA / F1 / NFL')).toEqual({
      catalogSlug: 'nba',
      customLabel: 'NBA / F1 / NFL',
    });
  });
});

const RAW_VENDORS_FIXTURE = {
  extractedAt: '2026-12-15',
  vendors: [
    {
      id: 'ming',
      name: 'Ming',
      tags: ['Envíos AR'],
      links: [{ label: 'WhatsApp', href: 'https://wa.me/8610000000000' }],
      notes: [],
      prices_base: { title: 'Precios', items: [{ item: 'Fan', price: '10$' }] },
      shipping_base: [],
      additional_details: [],
    },
    {
      id: 'eric',
      name: 'Eric',
      tags: ['Envíos AR'],
      links: [
        { label: 'WhatsApp', href: 'https://wa.me/8618045895247' },
        { label: 'Fan 3 🔑 bmd56789', href: 'https://eric-fan3.x.yupoo.com' },
        { label: 'Entrenamiento 2 🔑 2084888', href: 'https://eric-train2.x.yupoo.com' },
      ],
      extra_catalogs: [
        { label: 'Accesorios 🔑 66668888', href: 'https://eric-acc.x.yupoo.com' },
      ],
      notes: [
        'Precios en USD para Argentina, SIN envío incluido: el flete se cobra aparte por kilo (aprox. 0,20–0,25 kg por camiseta). Ver la pestaña "Pedidos especiales con Eric".',
      ],
      prices_base: {
        title: 'Precios Argentina',
        items: [{ item: 'Fan', price: '7$' }],
      },
      shipping_base: ['Argentina · EMS: 35$/kg', 'Argentina · Courier Golden Box: 45$/kg'],
      additional_details: [],
    },
    {
      id: 'bond',
      name: 'Bond',
      tags: ['Envíos AR', 'Envío gratis'],
      links: [
        { label: 'Catálogo 1', href: 'http://775180006.x.yupoo.com/categories/2854915' },
        { label: 'Catálogo 2', href: 'http://munichmy.x.yupoo.com/albums?tab=gallery' },
      ],
      notes: [],
      prices_base: {
        title: 'Precios',
        items: [
          { item: 'Fan', price: '8$' },
          { item: 'Short Fan', price: '8$' },
          { item: 'Short Player', price: '12$' },
          { item: 'Shorts', price: 'Fan 8$ / Player 12$' },
        ],
      },
      shipping_base: [],
      additional_details: [],
    },
    {
      id: 'jerry',
      name: 'Jerry',
      tags: ['Sin envíos a Argentina'],
      links: [{ label: 'WhatsApp', href: 'https://wa.me/8611111111111' }],
      notes: [],
      prices_base: { title: 'Precios', items: [{ item: 'Fan', price: '11$' }] },
      shipping_base: [],
      additional_details: [],
    },
    {
      id: 'king',
      name: 'King',
      tags: ['Sin envíos a Argentina'],
      links: [{ label: 'WhatsApp', href: 'https://wa.me/8622222222222' }],
      notes: [],
      prices_base: {
        title: 'Precios',
        items: [{ item: 'Shorts', price: '9$' }],
      },
      shipping_base: [],
      additional_details: [],
    },
    {
      id: 'mai',
      name: 'Mai',
      tags: ['Envíos AR'],
      links: [{ label: 'WhatsApp', href: 'https://wa.me/8633333333333' }],
      notes: [],
      prices_base: {
        title: 'Precios',
        items: [{ item: 'Shorts', price: '14$' }],
      },
      shipping_base: [],
      additional_details: [],
    },
    {
      id: 'annie',
      name: 'Annie',
      tags: ['Envíos AR'],
      links: [{ label: 'WhatsApp', href: 'https://wa.me/8644444444444' }],
      notes: [],
      prices_base: { title: 'Precios', items: [{ item: 'Fan', price: '12$' }] },
      shipping_base: ['China Post (avión): +10$', 'EMS (avión): +15$'],
      additional_details: [
        {
          summary: 'Argentina',
          title: 'Precios Argentina',
          items: [{ item: 'Fan', price: '12$' }],
          shipping: [],
        },
      ],
    },
    {
      id: 'huang',
      name: 'Huang',
      tags: ['Envíos AR'],
      links: [{ label: 'WhatsApp', href: 'https://wa.me/8655555555555' }],
      notes: [],
      prices_base: { title: 'Precios', items: [{ item: 'Fan', price: '12$' }] },
      shipping_base: ['China Post (avión): +10$'],
      additional_details: [
        {
          summary: 'Argentina',
          title: 'Precios Argentina',
          items: [{ item: 'Fan', price: '12$' }],
          shipping: [],
        },
      ],
    },
    {
      id: 'xiaoli',
      name: 'Xiaoli',
      tags: ['Envíos AR'],
      links: [{ label: 'WhatsApp', href: 'https://wa.me/8666666666666' }],
      notes: [],
      prices_base: { title: 'Precios', items: [{ item: 'Fan', price: '12$' }] },
      shipping_base: ['China Post (avión): +10$'],
      additional_details: [
        {
          summary: 'Argentina',
          title: 'Precios Argentina',
          items: [{ item: 'Fan', price: '12$' }],
          shipping: [],
        },
      ],
    },
  ],
};

const RAW_FAQ_FIXTURE = {
  faq: [
    { id: 1, question: '¿Cómo elijo el talle Fan o Player?', answers: ['Revisá la guía de talles.'] },
    {
      id: 13,
      question: '¿Dónde sigo el código de seguimiento?',
      answers: ['Andá a la pestaña de seguimiento y pegá el código que vas a ver ahí.'],
    },
    { id: 15, question: '¿Venden directamente en el sitio?', answers: ['Aviso legal.'] },
  ],
  specialShipping: {
    eric: {
      payment: 'PayPal directo',
      estimatedWeightPerShirt: '0.20–0.25 kg',
      argentinaOptions: [
        { method: 'EMS', rate: '35 USD/kg', estimatedDelivery: '15–25 días hábiles', notes: 'Correo Argentino / ARCA' },
        { method: 'Golden Box Express', rate: '45 USD/kg', estimatedDelivery: '30–35 días', notes: 'Courier vía Paraguay' },
      ],
      spainAndEurope: { currency: 'EUR', shippingIncluded: true, minimumUnits: 5 },
    },
  },
};

const rawVendorsPath = resolve(process.cwd(), 'reference/alewizard-vendors-raw.json');
const rawFaqPath = resolve(process.cwd(), 'reference/alewizard-faq-and-guides.json');
const hasLocalReferenceFiles = existsSync(rawVendorsPath) && existsSync(rawFaqPath);

describe('buildSeedDataset', () => {
  const dataset = buildSeedDataset(RAW_VENDORS_FIXTURE, RAW_FAQ_FIXTURE);

  it('excludes ming and keeps all other vendors from input', () => {
    expect(dataset.vendors).toHaveLength(8);
    expect(dataset.vendors.some((v) => v.slug === 'ming')).toBe(false);
  });

  it('normalizes every vendor link URL to HTTPS (including Bond legacy http links)', () => {
    expect(dataset.vendorLinks.length).toBeGreaterThan(8);
    for (const link of dataset.vendorLinks) {
      expect(link.url.startsWith('https://')).toBe(true);
    }

    const bond = dataset.vendors.find((v) => v.slug === 'bond');
    expect(bond).toBeDefined();
    const bondLinks = dataset.vendorLinks.filter((l) => l.vendorId === bond!.id);
    expect(
      bondLinks.some((l) => l.url === 'https://775180006.x.yupoo.com/categories/2854915')
    ).toBe(true);
    expect(
      bondLinks.some((l) => l.url === 'https://munichmy.x.yupoo.com/albums?tab=gallery')
    ).toBe(true);
    expect(dataset.vendorLinks.some((l) => l.url.includes('zhidian-inc.cn'))).toBe(false);
  });

  it('captures Eric special courier shipping details and 3 password-protected catalogs', () => {
    const eric = dataset.vendors.find((v) => v.slug === 'eric');
    expect(eric).toBeDefined();
    expect(eric!.specialShippingBadge).toBeTruthy();
    expect(eric!.specialShippingDetails).toContain('35 USD/kg');
    expect(eric!.specialShippingDetails).toContain('45 USD/kg');
    expect(eric!.notes).not.toContain('Ver la pestaña "Pedidos especiales con Eric"');
    expect(eric!.notes).toContain('Pedidos especiales');

    const ericProtected = dataset.vendorLinks.filter(
      (l) => l.vendorId === eric!.id && l.accessPassword !== null
    );
    expect(ericProtected).toHaveLength(3);
  });

  it('marks jerry and king as not shipping to Argentina while all other vendors ship to AR', () => {
    const noAr = dataset.vendors
      .filter((v) => !v.shipsToArgentina)
      .map((v) => v.slug)
      .sort();
    expect(noAr).toEqual(['jerry', 'king']);

    const yesAr = dataset.vendors.filter((v) => v.shipsToArgentina);
    expect(yesAr).toHaveLength(6);
  });

  it('drops duplicate combined Shorts rows when Short Fan/Player split exists, keeping standalone Shorts', () => {
    const getBasePrices = (slug: string) => {
      const vendor = dataset.vendors.find((v) => v.slug === slug)!;
      const baseList = dataset.vendorPriceLists.find(
        (pl) => pl.vendorId === vendor.id && pl.isPrimary
      )!;
      return dataset.vendorPrices.filter((p) => p.priceListId === baseList.id);
    };

    const bondPrices = getBasePrices('bond');
    expect(bondPrices.some((p) => p.displayPrice.includes('Fan 8$ / Player 12$'))).toBe(false);
    expect(bondPrices.some((p) => p.displayPrice === '8$')).toBe(true);

    const kingPrices = getBasePrices('king');
    const shortsCatalogId = dataset.productCatalog.find((c) => c.slug === 'shorts')!.id;
    expect(kingPrices.some((p) => p.catalogItemId === shortsCatalogId && p.displayPrice === '9$')).toBe(
      true
    );

    const maiPrices = getBasePrices('mai');
    expect(maiPrices.some((p) => p.catalogItemId === shortsCatalogId && p.displayPrice === '14$')).toBe(
      true
    );
  });

  it('promotes Precios Argentina to primary and renames global list to Resto del mundo for Annie, Huang, and Xiaoli', () => {
    for (const slug of ['annie', 'huang', 'xiaoli']) {
      const vendor = dataset.vendors.find((v) => v.slug === slug);
      expect(vendor).toBeDefined();
      const lists = dataset.vendorPriceLists
        .filter((pl) => pl.vendorId === vendor!.id)
        .sort((a, b) => a.sortOrder - b.sortOrder);

      expect(lists).toHaveLength(2);
      expect(lists[0]).toMatchObject({
        regionCode: 'ar',
        title: 'Precios Argentina',
        isPrimary: true,
        sortOrder: 1,
      });
      expect(lists[1]).toMatchObject({
        regionCode: 'global',
        title: 'Resto del mundo',
        isPrimary: false,
        sortOrder: 2,
      });
    }

    const annie = dataset.vendors.find((v) => v.slug === 'annie')!;
    const annieArList = dataset.vendorPriceLists.find(
      (pl) => pl.vendorId === annie.id && pl.regionCode === 'ar'
    )!;
    expect(annieArList.shippingSummary).toEqual([
      'China Post (avión): +10$',
      'EMS (avión): +15$',
    ]);
  });

  it('imports FAQs and updates FAQ #13 to reference /rastreo in neutral Spanish', () => {
    expect(dataset.faqs).toHaveLength(3);
    const faq13 = dataset.faqs.find((f) => f.sortOrder === 13);
    expect(faq13).toBeDefined();
    expect(faq13!.answer).toContain('/rastreo');
    expect(faq13!.answer).not.toContain('Andá');
    expect(faq13!.answer).not.toContain('pegá');
    expect(faq13!.answer).not.toContain('vas a ver');
  });

  it('generates single-line INSERT OR IGNORE SQL statements without raw embedded newlines', () => {
    const sql = generateSeedSql(dataset);
    const lines = sql
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('--'));
    expect(lines.length).toBeGreaterThan(30);
    for (const line of lines) {
      expect(line.startsWith('INSERT OR IGNORE INTO ')).toBe(true);
      expect(line.endsWith(');')).toBe(true);
    }
  });

  it.runIf(hasLocalReferenceFiles)(
    'also transforms local reference JSON files into 15 vendors (including GUI and GT) and 15 FAQs when present',
    () => {
      const rawVendors = JSON.parse(readFileSync(rawVendorsPath, 'utf8'));
      const rawFaq = JSON.parse(readFileSync(rawFaqPath, 'utf8'));
      const localDataset = buildSeedDataset(rawVendors, rawFaq);
      expect(localDataset.vendors).toHaveLength(15);
      expect(localDataset.faqs).toHaveLength(15);
      expect(localDataset.vendorLinks.some((l) => l.url.includes('zhidian-inc.cn'))).toBe(false);

      const gui = localDataset.vendors.find((v) => v.slug === 'gui');
      expect(gui).toBeDefined();
      expect(gui).toMatchObject({
        slug: 'gui',
        name: 'GUI',
        hasFreeShipping: true,
        shipsToArgentina: true,
        notes: 'Medios de pago: PayPal y Western Union.',
      });

      const guiLinks = localDataset.vendorLinks.filter((l) => l.vendorId === gui!.id);
      expect(guiLinks).toHaveLength(1);
      expect(guiLinks[0]).toMatchObject({
        kind: 'whatsapp',
        label: 'WhatsApp',
        url: 'https://wa.me/message/KNUZRWRXZ6A4A1',
      });

      const guiLists = localDataset.vendorPriceLists.filter((pl) => pl.vendorId === gui!.id);
      expect(guiLists).toHaveLength(1);
      expect(guiLists[0]).toMatchObject({
        regionCode: 'global',
        title: 'Precios',
        currency: 'USD',
        isPrimary: true,
      });

      const guiPrices = localDataset.vendorPrices.filter(
        (p) => p.priceListId === guiLists[0]!.id
      );
      expect(guiPrices).toHaveLength(26);
      expect(guiPrices.every((p) => p.catalogItemId !== null)).toBe(true);

      const catalogIdBySlug = new Map(localDataset.productCatalog.map((c) => [c.slug, c.id]));
      const findGuiPrice = (slug: string, customLabel: string | null = null) =>
        guiPrices.find(
          (p) => p.catalogItemId === catalogIdBySlug.get(slug) && p.customLabel === customLabel
        );
      expect(findGuiPrice('fan')?.displayPrice).toBe('12$');
      expect(findGuiPrice('player')?.displayPrice).toBe('14$');
      expect(findGuiPrice('retro')?.displayPrice).toBe('18$');
      expect(findGuiPrice('f1', 'F1 manga corta')?.displayPrice).toBe('18$');
      expect(findGuiPrice('jacket', 'Campera F1')?.displayPrice).toBe('38$');

      const gt = localDataset.vendors.find((v) => v.slug === 'gt');
      expect(gt).toBeDefined();
      expect(gt).toMatchObject({
        slug: 'gt',
        name: 'GT',
        hasFreeShipping: true,
        shipsToArgentina: true,
        notes: 'Medios de pago: PayPal y Western Union.',
      });

      const gtLinks = localDataset.vendorLinks.filter((l) => l.vendorId === gt!.id);
      expect(gtLinks).toHaveLength(1);
      expect(gtLinks[0]).toMatchObject({
        kind: 'whatsapp',
        label: 'WhatsApp',
        url: 'https://wa.me/8618820685227',
      });

      const gtLists = localDataset.vendorPriceLists.filter((pl) => pl.vendorId === gt!.id);
      expect(gtLists).toHaveLength(1);
      expect(gtLists[0]).toMatchObject({
        regionCode: 'global',
        title: 'Precios',
        currency: 'USD',
        isPrimary: true,
        shippingSummary: guiLists[0]!.shippingSummary,
      });

      const gtPrices = localDataset.vendorPrices
        .filter((p) => p.priceListId === gtLists[0]!.id)
        .map(({ catalogItemId, customLabel, valueType, amountMin, amountMax, displayPrice, sortOrder }) => ({
          catalogItemId,
          customLabel,
          valueType,
          amountMin,
          amountMax,
          displayPrice,
          sortOrder,
        }));
      const normalizedGuiPrices = guiPrices.map(
        ({ catalogItemId, customLabel, valueType, amountMin, amountMax, displayPrice, sortOrder }) => ({
          catalogItemId,
          customLabel,
          valueType,
          amountMin,
          amountMax,
          displayPrice,
          sortOrder,
        })
      );
      expect(gtPrices).toEqual(normalizedGuiPrices);
    }
  );
});
