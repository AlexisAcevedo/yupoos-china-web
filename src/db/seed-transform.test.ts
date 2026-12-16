import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildSeedDataset,
  extractLabelAndPassword,
  generateSeedSql,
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

describe('buildSeedDataset', () => {
  const rawVendors = JSON.parse(
    readFileSync(resolve(process.cwd(), 'reference/alewizard-vendors-raw.json'), 'utf8')
  );
  const rawFaq = JSON.parse(
    readFileSync(resolve(process.cwd(), 'reference/alewizard-faq-and-guides.json'), 'utf8')
  );

  const dataset = buildSeedDataset(rawVendors, rawFaq);

  it('imports exactly 13 vendors and excludes ming', () => {
    expect(dataset.vendors).toHaveLength(13);
    expect(dataset.vendors.some((v) => v.slug === 'ming')).toBe(false);
  });

  it('normalizes every vendor link URL to HTTPS (including Bond legacy http links)', () => {
    expect(dataset.vendorLinks.length).toBeGreaterThan(30);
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

  it('marks jerry and king as not shipping to Argentina while all other 11 ship to AR', () => {
    const noAr = dataset.vendors
      .filter((v) => !v.shipsToArgentina)
      .map((v) => v.slug)
      .sort();
    expect(noAr).toEqual(['jerry', 'king']);

    const yesAr = dataset.vendors.filter((v) => v.shipsToArgentina);
    expect(yesAr).toHaveLength(11);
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

  it('imports all 15 FAQs and updates FAQ #13 to reference /rastreo in neutral Spanish', () => {
    expect(dataset.faqs).toHaveLength(15);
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
    expect(lines.length).toBeGreaterThan(400);
    for (const line of lines) {
      expect(line.startsWith('INSERT OR IGNORE INTO ')).toBe(true);
      expect(line.endsWith(');')).toBe(true);
    }
  });
});
