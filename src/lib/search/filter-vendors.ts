export type PriceValueType = 'fixed' | 'range' | 'surcharge' | 'consult';

export interface PublicVendorLink {
  id: number;
  kind: 'whatsapp' | 'telegram' | 'catalog' | 'extra_catalog';
  label: string;
  url: string;
  accessPassword: string | null;
}

export interface PublicPriceItem {
  id: number;
  catalogSlug: string | null;
  catalogName: string | null;
  catalogAliases: string[];
  customLabel: string | null;
  valueType: PriceValueType;
  amountMin: number | null;
  amountMax: number | null;
  displayPrice: string;
}

export interface PublicPriceList {
  id: number;
  regionCode: 'global' | 'ar' | 'latam' | 'es' | 'eu_us' | 'co_pe';
  title: string;
  currency: string;
  isPrimary: boolean;
  shippingSummary: string[];
  notes: string | null;
  items: PublicPriceItem[];
}

export interface PublicVendor {
  id: number;
  slug: string;
  name: string;
  shipsToArgentina: boolean;
  hasFreeShipping: boolean;
  specialShippingBadge: string | null;
  specialShippingDetails: string | null;
  notes: string | null;
  updatedAt?: string;
  links: PublicVendorLink[];
  priceLists: PublicPriceList[];
}

export interface VendorFilterOptions {
  query?: string;
  onlyArgentina?: boolean;
  onlyFreeShipping?: boolean;
  catalogSlug?: string;
}

export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s/+.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildVendorSearchTokens(vendor: PublicVendor): {
  raw: string;
  tokens: string[];
} {
  const parts: string[] = [
    vendor.name,
    vendor.slug,
    vendor.specialShippingBadge ?? '',
    vendor.specialShippingDetails ?? '',
    vendor.notes ?? '',
  ];

  for (const link of vendor.links) {
    parts.push(link.label);
  }

  for (const list of vendor.priceLists) {
    parts.push(list.title, list.notes ?? '', ...list.shippingSummary);
    for (const item of list.items) {
      if (item.catalogName) parts.push(item.catalogName);
      if (item.customLabel) parts.push(item.customLabel);
      if (item.catalogAliases.length > 0) parts.push(...item.catalogAliases);
    }
  }

  const raw = normalizeSearchText(parts.join(' '));
  const tokens = raw.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return { raw, tokens };
}

function vendorHasCatalogSlug(vendor: PublicVendor, catalogSlug: string): boolean {
  return vendor.priceLists.some((list) =>
    list.items.some((item) => item.catalogSlug === catalogSlug)
  );
}

export function filterVendors(
  vendors: PublicVendor[],
  options: VendorFilterOptions = {}
): PublicVendor[] {
  const normalizedQuery = normalizeSearchText(options.query ?? '');
  const terms = normalizedQuery ? normalizedQuery.split(' ').filter(Boolean) : [];
  const catalogSlug = options.catalogSlug?.trim() || '';

  return vendors.filter((vendor) => {
    if (options.onlyArgentina && !vendor.shipsToArgentina) return false;
    if (options.onlyFreeShipping && !vendor.hasFreeShipping) return false;
    if (catalogSlug && !vendorHasCatalogSlug(vendor, catalogSlug)) return false;

    if (terms.length > 0) {
      const { raw, tokens } = buildVendorSearchTokens(vendor);
      for (const term of terms) {
        const isAlnumOnly = /^[\p{L}\p{N}]+$/u.test(term);
        const matched = isAlnumOnly
          ? tokens.some((token) => token.startsWith(term))
          : raw.includes(term);
        if (!matched) return false;
      }
    }

    return true;
  });
}
