import { describe, expect, it } from 'vitest';
import type { PublicVendor } from '@/lib/search/filter-vendors';
import {
  convertPriceRowDisplay,
  extractVendorBasePrices,
  formatArsWhole,
  formatBasePrice,
  isCurrencyMode,
} from './currency';

describe('isCurrencyMode', () => {
  it('accepts supported currency modes and rejects unknown values', () => {
    expect(isCurrencyMode('usd')).toBe(true);
    expect(isCurrencyMode('cripto')).toBe(true);
    expect(isCurrencyMode('oficial')).toBe(true);
    expect(isCurrencyMode('paypal')).toBe(true);
    expect(isCurrencyMode('eur')).toBe(false);
    expect(isCurrencyMode(null)).toBe(false);
  });
});

describe('formatArsWhole & formatBasePrice', () => {
  it('formats whole ARS pesos with dot thousands separators', () => {
    expect(formatArsWhole(10080.4)).toBe('$10.080');
    expect(formatArsWhole(1440.6)).toBe('$1.441');
  });

  it('formats USD as "<amount> USD" by default and falls back to original currency when non-USD or missing rate', () => {
    expect(formatBasePrice(7, 'USD', 'usd', 1200)).toBe('7 USD');
    expect(formatBasePrice(7.5, 'USD', 'usd', 1200)).toBe('7,5 USD');
    expect(formatBasePrice(7, 'USD', 'cripto', 1200)).toBe('$8.400 ARS');
    expect(formatBasePrice(15, 'EUR', 'cripto', 1200)).toBe('15 EUR');
    expect(formatBasePrice(7, 'USD', 'cripto', null)).toBe('7 USD');
  });
});

describe('convertPriceRowDisplay', () => {
  it('formats USD rows uniformly as "<amount> USD" in USD mode and converts cleanly to ARS and back', () => {
    const fixedRow = {
      valueType: 'fixed' as const,
      amountMin: 7,
      amountMax: null,
      displayPrice: '7$',
      currency: 'USD',
    };

    expect(convertPriceRowDisplay(fixedRow, 'usd', null)).toBe('7 USD');
    expect(convertPriceRowDisplay(fixedRow, 'cripto', 1200)).toBe('$8.400 ARS');
    expect(convertPriceRowDisplay(fixedRow, 'usd', 1200)).toBe('7 USD');

    expect(
      convertPriceRowDisplay(
        { valueType: 'fixed', amountMin: 7.5, amountMax: null, displayPrice: '7.5$', currency: 'USD' },
        'usd',
        null
      )
    ).toBe('7,5 USD');

    expect(
      convertPriceRowDisplay(
        { valueType: 'range', amountMin: 10, amountMax: 12, displayPrice: '10$–12$', currency: 'USD' },
        'usd',
        null
      )
    ).toBe('10–12 USD');

    expect(
      convertPriceRowDisplay(
        { valueType: 'surcharge', amountMin: 1, amountMax: null, displayPrice: '+1$', currency: 'USD' },
        'usd',
        null
      )
    ).toBe('+1 USD');

    expect(
      convertPriceRowDisplay(
        { valueType: 'surcharge', amountMin: 1, amountMax: 2, displayPrice: '+1$/+2$', currency: 'USD' },
        'usd',
        null
      )
    ).toBe('+1/+2 USD');
  });

  it('converts fixed, range, and surcharge USD rows and preserves consult or EUR rows', () => {
    expect(
      convertPriceRowDisplay(
        { valueType: 'fixed', amountMin: 12, amountMax: null, displayPrice: '12$', currency: 'USD' },
        'cripto',
        1200
      )
    ).toBe('$14.400 ARS');

    expect(
      convertPriceRowDisplay(
        { valueType: 'range', amountMin: 10, amountMax: 12, displayPrice: '10$–12$', currency: 'USD' },
        'oficial',
        1000
      )
    ).toBe('$10.000–$12.000 ARS');

    expect(
      convertPriceRowDisplay(
        { valueType: 'surcharge', amountMin: 1, amountMax: null, displayPrice: '+1$', currency: 'USD' },
        'oficial',
        1000
      )
    ).toBe('+$1.000 ARS');

    expect(
      convertPriceRowDisplay(
        { valueType: 'surcharge', amountMin: 1, amountMax: 2, displayPrice: '+1$/+2$', currency: 'USD' },
        'oficial',
        1000
      )
    ).toBe('+$1.000/+$2.000 ARS');

    expect(
      convertPriceRowDisplay(
        { valueType: 'consult', amountMin: null, amountMax: null, displayPrice: 'Consultar', currency: 'USD' },
        'oficial',
        1000
      )
    ).toBe('Consultar');

    expect(
      convertPriceRowDisplay(
        { valueType: 'fixed', amountMin: 10, amountMax: null, displayPrice: '10€', currency: 'EUR' },
        'cripto',
        1200
      )
    ).toBe('10€');
  });
});

describe('extractVendorBasePrices', () => {
  it('picks the lowest Fan and Player prices across brand variants on the primary list', () => {
    const vendor: PublicVendor = {
      id: 1,
      slug: 'meiou',
      name: 'Meiou',
      shipsToArgentina: true,
      hasFreeShipping: true,
      specialShippingBadge: null,
      specialShippingDetails: null,
      notes: null,
      links: [],
      priceLists: [
        {
          id: 10,
          regionCode: 'global',
          title: 'Precios',
          currency: 'USD',
          isPrimary: true,
          shippingSummary: [],
          notes: null,
          items: [
            {
              id: 1,
              catalogSlug: 'fan',
              catalogName: 'Camiseta Fan',
              catalogAliases: [],
              customLabel: null,
              valueType: 'fixed',
              amountMin: 11,
              amountMax: null,
              displayPrice: '11$',
            },
            {
              id: 2,
              catalogSlug: 'player_nike',
              catalogName: 'Player Nike',
              catalogAliases: [],
              customLabel: null,
              valueType: 'fixed',
              amountMin: 15,
              amountMax: null,
              displayPrice: '15$',
            },
            {
              id: 3,
              catalogSlug: 'player_adidas',
              catalogName: 'Player Adidas',
              catalogAliases: [],
              customLabel: null,
              valueType: 'fixed',
              amountMin: 13,
              amountMax: null,
              displayPrice: '13$',
            },
          ],
        },
      ],
    };

    expect(extractVendorBasePrices(vendor)).toEqual({
      fanMin: 11,
      playerMin: 13,
      currency: 'USD',
    });
  });
});
