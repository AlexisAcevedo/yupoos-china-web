import type { PriceValueType, PublicVendor } from '@/lib/search/filter-vendors';
import type { DollarRateKey } from './rates';

export type CurrencyMode = 'usd' | DollarRateKey;

export const CURRENCY_STORAGE_KEY = 'preferred-currency';
export const CURRENCY_CHANGE_EVENT = 'yupoos:currency-change';

export const CURRENCY_OPTIONS: ReadonlyArray<{ mode: CurrencyMode; label: string }> = [
  { mode: 'usd', label: 'USD' },
  { mode: 'cripto', label: 'ARS (ARQ)' },
  { mode: 'oficial', label: 'ARS (Oficial)' },
  { mode: 'paypal', label: 'ARS (PayPal)' },
];

const PLAYER_CATALOG_SLUGS = new Set([
  'player',
  'player_adidas',
  'player_nike',
  'player_puma',
]);

export function isCurrencyMode(value: unknown): value is CurrencyMode {
  return (
    value === 'usd' ||
    value === 'cripto' ||
    value === 'oficial' ||
    value === 'paypal'
  );
}

/**
 * Formats an ARS amount rounded to whole pesos using Argentine thousands separators.
 */
export function formatArsWhole(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$${formatted}`;
}

/**
 * Formats a numeric amount without trailing ".00" for whole numbers and comma decimals otherwise.
 */
export function formatAmountNumber(amount: number): string {
  if (Number.isInteger(amount)) {
    return String(amount);
  }
  const fixed = amount.toFixed(2).replace(/0$/, '');
  return fixed.replace('.', ',');
}

/**
 * Formats a USD amount without trailing ".00" for whole numbers and comma decimals otherwise.
 * @deprecated Use formatAmountNumber or formatBasePrice instead.
 */
export function formatUsdWholeOrDecimal(amount: number): string {
  return formatAmountNumber(amount);
}

/**
 * Formats a single base price in "<amount> USD" or converts it to whole ARS when an ARS rate is active.
 */
export function formatBasePrice(
  usdAmount: number,
  currency: string,
  mode: CurrencyMode,
  sellRate: number | null
): string {
  if (mode === 'usd' || currency !== 'USD' || sellRate === null || sellRate <= 0) {
    return `${formatAmountNumber(usdAmount)} ${currency}`;
  }
  return `${formatArsWhole(usdAmount * sellRate)} ARS`;
}

export interface ConvertiblePriceRow {
  valueType: PriceValueType;
  amountMin: number | null;
  amountMax: number | null;
  displayPrice: string;
  currency: string;
}

/**
 * Formats a table price row uniformly as "<amount> USD" in USD mode or converted to ARS when active.
 */
export function convertPriceRowDisplay(
  row: ConvertiblePriceRow,
  mode: CurrencyMode,
  sellRate: number | null
): string {
  if (row.valueType === 'consult' || row.amountMin === null) {
    return row.displayPrice;
  }

  if (mode !== 'usd' && row.currency === 'USD' && sellRate !== null && sellRate > 0) {
    const minArs = formatArsWhole(row.amountMin * sellRate);
    if (row.valueType === 'surcharge') {
      if (row.amountMax !== null) {
        return `+${minArs}/+${formatArsWhole(row.amountMax * sellRate)} ARS`;
      }
      return `+${minArs} ARS`;
    }

    if (row.valueType === 'range' && row.amountMax !== null) {
      return `${minArs}–${formatArsWhole(row.amountMax * sellRate)} ARS`;
    }

    return `${minArs} ARS`;
  }

  if (row.currency === 'USD') {
    const minFormatted = formatAmountNumber(row.amountMin);
    if (row.valueType === 'surcharge') {
      if (row.amountMax !== null) {
        return `+${minFormatted}/+${formatAmountNumber(row.amountMax)} USD`;
      }
      return `+${minFormatted} USD`;
    }

    if (row.valueType === 'range' && row.amountMax !== null) {
      return `${minFormatted}–${formatAmountNumber(row.amountMax)} USD`;
    }

    return `${minFormatted} USD`;
  }

  return row.displayPrice;
}

export interface VendorBasePrices {
  fanMin: number | null;
  playerMin: number | null;
  currency: string;
}

/**
 * Extracts minimum Fan and Player prices from a vendor's primary price list.
 */
export function extractVendorBasePrices(vendor: PublicVendor): VendorBasePrices {
  const primaryList =
    vendor.priceLists.find((l) => l.isPrimary) ?? vendor.priceLists[0];
  if (!primaryList) {
    return { fanMin: null, playerMin: null, currency: 'USD' };
  }

  let fanMin: number | null = null;
  let playerMin: number | null = null;

  for (const item of primaryList.items) {
    if (!item.catalogSlug || item.amountMin === null) continue;
    if (item.catalogSlug === 'fan') {
      fanMin = fanMin === null ? item.amountMin : Math.min(fanMin, item.amountMin);
    } else if (PLAYER_CATALOG_SLUGS.has(item.catalogSlug)) {
      playerMin =
        playerMin === null ? item.amountMin : Math.min(playerMin, item.amountMin);
    }
  }

  return {
    fanMin,
    playerMin,
    currency: primaryList.currency,
  };
}
