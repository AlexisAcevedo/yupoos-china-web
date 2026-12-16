import { describe, expect, it } from 'vitest';
import {
  filterVendors,
  isVendorSortMode,
  normalizeSearchText,
  sortVendors,
  type PublicVendor,
} from './filter-vendors';

const sampleVendors: PublicVendor[] = [
  {
    id: 1,
    slug: 'eric',
    name: 'Eric',
    shipsToArgentina: true,
    hasFreeShipping: false,
    specialShippingBadge: 'Flete aparte por kg / Courier',
    specialShippingDetails: 'EMS 35 USD/kg o Courier Golden Box Express 45 USD/kg vía Paraguay.',
    notes: null,
    links: [
      {
        id: 1,
        kind: 'whatsapp',
        label: 'WhatsApp',
        url: 'https://wa.me/8618045895247',
        accessPassword: null,
      },
    ],
    priceLists: [
      {
        id: 10,
        regionCode: 'ar',
        title: 'Precios Argentina (USD, sin envío)',
        currency: 'USD',
        isPrimary: true,
        shippingSummary: ['Argentina · EMS: 35$/kg'],
        notes: null,
        items: [
          {
            id: 100,
            catalogSlug: 'short_fan',
            catalogName: 'Short Fan',
            catalogAliases: ['short', 'shorts fan'],
            customLabel: null,
            valueType: 'fixed',
            amountMin: 7,
            amountMax: null,
            displayPrice: '7$',
          },
          {
            id: 101,
            catalogSlug: null,
            catalogName: null,
            catalogAliases: [],
            customLabel: 'Botines',
            valueType: 'range',
            amountMin: 40,
            amountMax: 50,
            displayPrice: '40$–50$',
          },
        ],
      },
    ],
  },
  {
    id: 2,
    slug: 'huang',
    name: 'Huang (M)',
    shipsToArgentina: true,
    hasFreeShipping: true,
    specialShippingBadge: null,
    specialShippingDetails: null,
    notes: null,
    links: [],
    priceLists: [
      {
        id: 20,
        regionCode: 'global',
        title: 'Precios',
        currency: 'USD',
        isPrimary: true,
        shippingSummary: ['4 piezas: 0$'],
        notes: null,
        items: [
          {
            id: 200,
            catalogSlug: 'training_kit',
            catalogName: 'Kit Entrenamiento',
            catalogAliases: ['conjunto', 'conjuntos', 'training suit'],
            customLabel: null,
            valueType: 'fixed',
            amountMin: 35,
            amountMax: null,
            displayPrice: '35$',
          },
          {
            id: 201,
            catalogSlug: null,
            catalogName: null,
            catalogAliases: [],
            customLabel: 'Under Armour',
            valueType: 'fixed',
            amountMin: 28,
            amountMax: null,
            displayPrice: '28$',
          },
        ],
      },
    ],
  },
  {
    id: 3,
    slug: 'lina',
    name: 'Li Na',
    shipsToArgentina: true,
    hasFreeShipping: true,
    specialShippingBadge: null,
    specialShippingDetails: null,
    notes: null,
    links: [],
    priceLists: [
      {
        id: 30,
        regionCode: 'latam',
        title: 'Precios Sudamérica (USD)',
        currency: 'USD',
        isPrimary: true,
        shippingSummary: [],
        notes: null,
        items: [
          {
            id: 300,
            catalogSlug: 'retro',
            catalogName: 'Retro',
            catalogAliases: ['camiseta retro', 'vintage'],
            customLabel: null,
            valueType: 'fixed',
            amountMin: 16,
            amountMax: null,
            displayPrice: '16$',
          },
        ],
      },
    ],
  },
  {
    id: 4,
    slug: 'meiou',
    name: 'Mei Ou',
    shipsToArgentina: true,
    hasFreeShipping: true,
    specialShippingBadge: null,
    specialShippingDetails: null,
    notes: null,
    links: [],
    priceLists: [
      {
        id: 40,
        regionCode: 'global',
        title: 'Precios',
        currency: 'USD',
        isPrimary: true,
        shippingSummary: ['4 piezas: 0$'],
        notes: null,
        items: [
          {
            id: 400,
            catalogSlug: 'windbreaker',
            catalogName: 'Rompevientos / Windbreaker',
            catalogAliases: ['rompevientos', 'windbreaker', 'campera'],
            customLabel: null,
            valueType: 'range',
            amountMin: 30,
            amountMax: 35,
            displayPrice: '30$/35$',
          },
        ],
      },
    ],
  },
  {
    id: 5,
    slug: 'jerry',
    name: 'Jerry',
    shipsToArgentina: false,
    hasFreeShipping: true,
    specialShippingBadge: null,
    specialShippingDetails: null,
    notes: null,
    links: [],
    priceLists: [
      {
        id: 50,
        regionCode: 'global',
        title: 'Precios',
        currency: 'USD',
        isPrimary: true,
        shippingSummary: ['Desde 3 piezas: Gratis'],
        notes: null,
        items: [
          {
            id: 500,
            catalogSlug: 'fan',
            catalogName: 'Fan',
            catalogAliases: ['camiseta fan'],
            customLabel: null,
            valueType: 'fixed',
            amountMin: 11,
            amountMax: null,
            displayPrice: '11$',
          },
        ],
      },
    ],
  },
];

describe('normalizeSearchText', () => {
  it('lowercases and strips Spanish diacritics', () => {
    expect(normalizeSearchText('Envíos Económicos · México / Perú')).toBe(
      'envios economicos mexico / peru'
    );
  });
});

describe('filterVendors', () => {
  it('matches by vendor name case-insensitively', () => {
    expect(filterVendors(sampleVendors, { query: 'eric' }).map((v) => v.slug)).toEqual(['eric']);
    expect(filterVendors(sampleVendors, { query: 'Li Na' }).map((v) => v.slug)).toEqual(['lina']);
  });

  it('matches by canonical product names and aliases', () => {
    expect(filterVendors(sampleVendors, { query: 'windbreaker' }).map((v) => v.slug)).toEqual([
      'meiou',
    ]);
    expect(filterVendors(sampleVendors, { query: 'conjuntos' }).map((v) => v.slug)).toEqual([
      'huang',
    ]);
    expect(filterVendors(sampleVendors, { query: 'short fan' }).map((v) => v.slug)).toEqual([
      'eric',
    ]);
  });

  it('matches by custom item labels and special shipping notes', () => {
    expect(filterVendors(sampleVendors, { query: 'under armour' }).map((v) => v.slug)).toEqual([
      'huang',
    ]);
    expect(filterVendors(sampleVendors, { query: 'botines' }).map((v) => v.slug)).toEqual(['eric']);
    expect(filterVendors(sampleVendors, { query: 'courier' }).map((v) => v.slug)).toEqual(['eric']);
    expect(filterVendors(sampleVendors, { query: 'golden box' }).map((v) => v.slug)).toEqual([
      'eric',
    ]);
  });

  it('applies boolean and catalogSlug filters strictly', () => {
    expect(
      filterVendors(sampleVendors, { onlyArgentina: true }).map((v) => v.slug)
    ).not.toContain('jerry');

    expect(
      filterVendors(sampleVendors, { onlyFreeShipping: true }).map((v) => v.slug)
    ).not.toContain('eric');

    expect(
      filterVendors(sampleVendors, { catalogSlug: 'short_fan' }).map((v) => v.slug)
    ).toEqual(['eric']);
  });
});

describe('isVendorSortMode & sortVendors', () => {
  it('validates supported sort modes', () => {
    expect(isVendorSortMode('default')).toBe(true);
    expect(isVendorSortMode('name_asc')).toBe(true);
    expect(isVendorSortMode('price_asc')).toBe(true);
    expect(isVendorSortMode('price_desc')).toBe(true);
    expect(isVendorSortMode('rating')).toBe(false);
    expect(isVendorSortMode(null)).toBe(false);
  });

  it('sorts by name A-Z, price ascending, and price descending with unpriced vendors last', () => {
    const pricedVendors: PublicVendor[] = [
      {
        ...sampleVendors[0],
        slug: 'zeta',
        name: 'Zeta',
        priceLists: [
          {
            ...sampleVendors[0].priceLists[0],
            items: [
              {
                id: 1,
                catalogSlug: 'fan',
                catalogName: 'Camiseta Fan',
                catalogAliases: [],
                customLabel: null,
                valueType: 'fixed',
                amountMin: 12,
                amountMax: null,
                displayPrice: '12$',
              },
            ],
          },
        ],
      },
      {
        ...sampleVendors[4],
        slug: 'alfa',
        name: 'Alfa',
        priceLists: [
          {
            ...sampleVendors[4].priceLists[0],
            items: [
              {
                id: 2,
                catalogSlug: 'player',
                catalogName: 'Camiseta Player',
                catalogAliases: [],
                customLabel: null,
                valueType: 'fixed',
                amountMin: 18,
                amountMax: null,
                displayPrice: '18$',
              },
            ],
          },
        ],
      },
      {
        ...sampleVendors[2],
        slug: 'noprice',
        name: 'Beta',
        priceLists: [
          {
            ...sampleVendors[2].priceLists[0],
            items: [],
          },
        ],
      },
      {
        ...sampleVendors[1],
        slug: 'gamma',
        name: 'Gamma',
        priceLists: [
          {
            ...sampleVendors[1].priceLists[0],
            items: [
              {
                id: 3,
                catalogSlug: 'fan',
                catalogName: 'Camiseta Fan',
                catalogAliases: [],
                customLabel: null,
                valueType: 'fixed',
                amountMin: 7,
                amountMax: null,
                displayPrice: '7$',
              },
            ],
          },
        ],
      },
    ];

    expect(sortVendors(pricedVendors, 'default').map((v) => v.slug)).toEqual([
      'zeta',
      'alfa',
      'noprice',
      'gamma',
    ]);
    expect(sortVendors(pricedVendors, 'name_asc').map((v) => v.slug)).toEqual([
      'alfa',
      'noprice',
      'gamma',
      'zeta',
    ]);
    expect(sortVendors(pricedVendors, 'price_asc').map((v) => v.slug)).toEqual([
      'gamma',
      'zeta',
      'alfa',
      'noprice',
    ]);
    expect(sortVendors(pricedVendors, 'price_desc').map((v) => v.slug)).toEqual([
      'alfa',
      'zeta',
      'gamma',
      'noprice',
    ]);
  });
});
