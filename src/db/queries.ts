import { asc, eq } from 'drizzle-orm';
import type { AppDatabase } from './client';
import {
  faqs,
  productCatalog,
  vendorLinks,
  vendorPriceLists,
  vendorPrices,
  vendors,
} from './schema';
import type {
  PublicPriceItem,
  PublicPriceList,
  PublicVendor,
  PublicVendorLink,
} from '@/lib/search/filter-vendors';

export interface CatalogProductSummary {
  id: number;
  slug: string;
  name: string;
  category: 'jerseys' | 'shorts' | 'kits' | 'outerwear' | 'other_sports' | 'extras';
  aliases: string[];
  sortOrder: number;
}

export interface PublicFaqItem {
  id: number;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
}

function safeParseJsonStringArray(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((entry): entry is string => typeof entry === 'string');
    }
  } catch {
    // Ignore malformed JSON strings and fall back to empty array
  }
  return [];
}

export async function getCatalogProducts(
  db: AppDatabase
): Promise<CatalogProductSummary[]> {
  const rows = await db
    .select()
    .from(productCatalog)
    .orderBy(asc(productCatalog.sortOrder), asc(productCatalog.id));

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    aliases: safeParseJsonStringArray(row.aliases),
    sortOrder: row.sortOrder,
  }));
}

export async function getPublicDirectoryData(db: AppDatabase): Promise<{
  vendors: PublicVendor[];
  catalog: CatalogProductSummary[];
}> {
  const [vendorRows, linkRows, listRows, priceRows, catalog] = await Promise.all([
    db
      .select()
      .from(vendors)
      .where(eq(vendors.isActive, true))
      .orderBy(asc(vendors.sortOrder), asc(vendors.id)),
    db
      .select()
      .from(vendorLinks)
      .orderBy(asc(vendorLinks.sortOrder), asc(vendorLinks.id)),
    db
      .select()
      .from(vendorPriceLists)
      .orderBy(asc(vendorPriceLists.sortOrder), asc(vendorPriceLists.id)),
    db
      .select()
      .from(vendorPrices)
      .orderBy(asc(vendorPrices.sortOrder), asc(vendorPrices.id)),
    getCatalogProducts(db),
  ]);

  const catalogById = new Map(catalog.map((item) => [item.id, item]));

  const linksByVendor = new Map<number, PublicVendorLink[]>();
  for (const link of linkRows) {
    const bucket = linksByVendor.get(link.vendorId) ?? [];
    bucket.push({
      id: link.id,
      kind: link.kind,
      label: link.label,
      url: link.url,
      accessPassword: link.accessPassword,
    });
    linksByVendor.set(link.vendorId, bucket);
  }

  const pricesByList = new Map<number, PublicPriceItem[]>();
  for (const price of priceRows) {
    const catalogEntry = price.catalogItemId
      ? catalogById.get(price.catalogItemId)
      : undefined;
    const bucket = pricesByList.get(price.priceListId) ?? [];
    bucket.push({
      id: price.id,
      catalogSlug: catalogEntry?.slug ?? null,
      catalogName: catalogEntry?.name ?? null,
      catalogAliases: catalogEntry?.aliases ?? [],
      customLabel: price.customLabel,
      valueType: price.valueType,
      amountMin: price.amountMin,
      amountMax: price.amountMax,
      displayPrice: price.displayPrice,
    });
    pricesByList.set(price.priceListId, bucket);
  }

  const listsByVendor = new Map<number, PublicPriceList[]>();
  for (const list of listRows) {
    const bucket = listsByVendor.get(list.vendorId) ?? [];
    bucket.push({
      id: list.id,
      regionCode: list.regionCode,
      title: list.title,
      currency: list.currency,
      isPrimary: list.isPrimary,
      shippingSummary: safeParseJsonStringArray(list.shippingSummary),
      notes: list.notes,
      items: pricesByList.get(list.id) ?? [],
    });
    listsByVendor.set(list.vendorId, bucket);
  }

  const publicVendors: PublicVendor[] = vendorRows.map((vendor) => ({
    id: vendor.id,
    slug: vendor.slug,
    name: vendor.name,
    shipsToArgentina: vendor.shipsToArgentina,
    hasFreeShipping: vendor.hasFreeShipping,
    specialShippingBadge: vendor.specialShippingBadge,
    specialShippingDetails: vendor.specialShippingDetails,
    notes: vendor.notes,
    updatedAt: vendor.updatedAt,
    links: linksByVendor.get(vendor.id) ?? [],
    priceLists: listsByVendor.get(vendor.id) ?? [],
  }));

  return { vendors: publicVendors, catalog };
}

export async function getVendorBySlug(
  db: AppDatabase,
  slug: string
): Promise<PublicVendor | null> {
  const { vendors: allVendors } = await getPublicDirectoryData(db);
  return allVendors.find((vendor) => vendor.slug === slug) ?? null;
}

export async function getPublishedFaqs(
  db: AppDatabase
): Promise<PublicFaqItem[]> {
  const rows = await db
    .select()
    .from(faqs)
    .where(eq(faqs.isPublished, true))
    .orderBy(asc(faqs.sortOrder), asc(faqs.id));

  return rows.map((row) => ({
    id: row.id,
    question: row.question,
    answer: row.answer,
    category: row.category,
    sortOrder: row.sortOrder,
  }));
}
