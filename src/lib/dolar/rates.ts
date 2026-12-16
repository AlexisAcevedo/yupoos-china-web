export type DollarRateKey = 'oficial' | 'cripto' | 'paypal';

export interface DollarRate {
  key: DollarRateKey;
  label: string;
  buy: number;
  sell: number;
}

export interface DollarRatesResult {
  updatedAt: string;
  rates: DollarRate[];
  partial: boolean;
}

export const PAYPAL_PERCENT_FEE = 0.054;
export const PAYPAL_FIXED_FEE = 0.3;
export const PAYPAL_REF = 100.0;

const DOLAR_API_URL = 'https://dolarapi.com/v1/dolares';
const CRIPTO_YA_URL = 'https://criptoya.com/api/dolarapp/USDC/ARS/1';
const SALDO_BUY_URL = 'https://api.saldo.com.ar/v3/systems/banco/rates';
const SALDO_SELL_URL = 'https://api.saldo.com.ar/v3/systems/palpal/rates';
const REQUEST_TIMEOUT_MS = 6000;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculatePaypalNetAdjustment(): number {
  return (PAYPAL_REF + PAYPAL_FIXED_FEE) / (1 - PAYPAL_PERCENT_FEE) / PAYPAL_REF;
}

export function parseOficialRate(payload: unknown): DollarRate | null {
  if (!Array.isArray(payload)) return null;
  for (const item of payload) {
    if (
      item &&
      typeof item === 'object' &&
      'casa' in item &&
      item.casa === 'oficial'
    ) {
      const record = item as Record<string, unknown>;
      const buy = Number(record.compra);
      const sell = Number(record.venta);
      if (!Number.isFinite(buy) || !Number.isFinite(sell)) return null;
      return {
        key: 'oficial',
        label: 'Oficial',
        buy: round2(buy),
        sell: round2(sell),
      };
    }
  }
  return null;
}

export function parseCriptoRate(payload: unknown): DollarRate | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  const buy = Number(record.bid);
  const sell = Number(record.ask);
  if (!Number.isFinite(buy) || !Number.isFinite(sell)) return null;
  return {
    key: 'cripto',
    label: 'ARQ (Ex DolarApp)',
    buy: round2(buy),
    sell: round2(sell),
  };
}

function findSaldoRate(payload: unknown, targetId: string): number | null {
  if (!payload || typeof payload !== 'object') return null;
  const data = (payload as Record<string, unknown>).data;
  if (!Array.isArray(data)) return null;

  for (const item of data) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    if (record.id !== targetId) continue;
    const attrs = record.attributes;
    if (!attrs || typeof attrs !== 'object') return null;
    const price = Number((attrs as Record<string, unknown>).total_price);
    if (!Number.isFinite(price) || price <= 0) return null;
    return price;
  }
  return null;
}

export function parsePaypalRates(
  buyPayload: unknown,
  sellPayload: unknown
): DollarRate | null {
  const compraBruta = findSaldoRate(buyPayload, 'banco_palpal');
  const ventaInversa = findSaldoRate(sellPayload, 'palpal_banco');
  if (!compraBruta || !ventaInversa) return null;

  const adjustment = calculatePaypalNetAdjustment();
  const compraNeta = compraBruta * adjustment;
  const ventaNeta = 1 / ventaInversa / adjustment;

  return {
    key: 'paypal',
    label: 'PayPal (Saldo.com.ar)',
    buy: round2(ventaNeta),
    sell: round2(compraNeta),
  };
}

async function fetchJsonWithTimeout(
  fetchImpl: typeof fetch,
  url: string
): Promise<unknown> {
  const response = await fetchImpl(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${url}`);
  }
  return response.json();
}

export async function fetchAllDollarRates(
  fetchImpl: typeof fetch = fetch
): Promise<DollarRatesResult> {
  const [oficialRes, criptoRes, paypalRes] = await Promise.allSettled([
    fetchJsonWithTimeout(fetchImpl, DOLAR_API_URL).then(parseOficialRate),
    fetchJsonWithTimeout(fetchImpl, CRIPTO_YA_URL).then(parseCriptoRate),
    Promise.all([
      fetchJsonWithTimeout(fetchImpl, SALDO_BUY_URL),
      fetchJsonWithTimeout(fetchImpl, SALDO_SELL_URL),
    ]).then(([buyPayload, sellPayload]) => parsePaypalRates(buyPayload, sellPayload)),
  ]);

  const rates: DollarRate[] = [];
  let partial = false;

  for (const res of [oficialRes, criptoRes, paypalRes]) {
    if (res.status === 'fulfilled' && res.value !== null) {
      rates.push(res.value);
    } else {
      partial = true;
    }
  }

  return {
    updatedAt: new Date().toISOString(),
    rates,
    partial,
  };
}

export function formatArs(amount: number): string {
  const fixed = amount.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$${withDots},${decPart}`;
}
