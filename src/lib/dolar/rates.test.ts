import { describe, expect, it } from 'vitest';
import {
  calculatePaypalNetAdjustment,
  fetchAllDollarRates,
  formatArs,
  parseCriptoRate,
  parseOficialRate,
  parsePaypalRates,
} from './rates';

describe('calculatePaypalNetAdjustment', () => {
  it('matches DolarBot fee formula (5.4% + $0.30 over $100 ref)', () => {
    const factor = calculatePaypalNetAdjustment();
    expect(factor).toBeCloseTo(1.0602537, 6);
  });
});

describe('parseOficialRate', () => {
  it('extracts oficial buy and sell from DolarAPI array', () => {
    const rate = parseOficialRate([
      { casa: 'blue', nombre: 'Blue', compra: 1200, venta: 1220 },
      { casa: 'oficial', nombre: 'Oficial', compra: 1020.5, venta: 1060.5 },
    ]);
    expect(rate).toEqual({
      key: 'oficial',
      label: 'Oficial',
      buy: 1020.5,
      sell: 1060.5,
    });
  });

  it('returns null when oficial is absent', () => {
    expect(parseOficialRate([{ casa: 'blue', compra: 1200, venta: 1220 }])).toBeNull();
  });
});

describe('parseCriptoRate', () => {
  it('extracts ARQ (Ex DolarApp) bid/ask rounded to 2 decimals', () => {
    const rate = parseCriptoRate({ bid: 1412.346, ask: 1425.111 });
    expect(rate).toEqual({
      key: 'cripto',
      label: 'ARQ (Ex DolarApp)',
      buy: 1412.35,
      sell: 1425.11,
    });
  });
});

describe('parsePaypalRates', () => {
  it('computes net buy/sell matching bot.py Saldo.com.ar adjustment', () => {
    const buyPayload = {
      data: [
        { id: 'other', attributes: { total_price: 999 } },
        { id: 'banco_palpal', attributes: { total_price: 1350 } },
      ],
    };
    const sellPayload = {
      data: [{ id: 'palpal_banco', attributes: { total_price: 1 / 1300 } }],
    };

    const rate = parsePaypalRates(buyPayload, sellPayload);
    const factor = calculatePaypalNetAdjustment();

    expect(rate).toEqual({
      key: 'paypal',
      label: 'PayPal (Saldo.com.ar)',
      buy: Math.round((1300 / factor) * 100) / 100,
      sell: Math.round(1350 * factor * 100) / 100,
    });
  });

  it('returns null if required saldo IDs are missing or zero', () => {
    expect(parsePaypalRates({ data: [] }, { data: [] })).toBeNull();
  });
});

describe('fetchAllDollarRates', () => {
  it('returns available rates and partial=true when one source fails', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('dolarapi.com')) {
        return new Response(
          JSON.stringify([{ casa: 'oficial', nombre: 'Oficial', compra: 1010, venta: 1050 }]),
          { status: 200 }
        );
      }
      if (url.includes('criptoya.com')) {
        return new Response(JSON.stringify({ bid: 1400, ask: 1415 }), { status: 200 });
      }
      return new Response('Upstream error', { status: 502 });
    };

    const result = await fetchAllDollarRates(mockFetch);
    expect(result.partial).toBe(true);
    expect(result.rates.map((r) => r.key)).toEqual(['oficial', 'cripto']);
  });

  it('returns empty rates and partial=true when all upstreams fail', async () => {
    const failingFetch: typeof fetch = async () => {
      throw new Error('Network down');
    };
    const result = await fetchAllDollarRates(failingFetch);
    expect(result.partial).toBe(true);
    expect(result.rates).toEqual([]);
  });
});

describe('formatArs', () => {
  it('formats Argentine pesos with dot thousands and comma decimals', () => {
    expect(formatArs(1420.5)).toBe('$1.420,50');
    expect(formatArs(985)).toBe('$985,00');
  });
});
