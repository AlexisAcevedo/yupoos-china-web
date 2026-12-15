import { asc, eq } from 'drizzle-orm';
import type { AppDatabase } from './client';
import { getCatalogProducts, type CatalogProductSummary } from './queries';
import {
  faqs,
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

export interface AdminVendorSummary {
  id: number;
  slug: string;
  name: string;
  isActive: boolean;
  shipsToArgentina: boolean;
  hasFreeShipping: boolean;
  specialShippingBadge: string | null;
  sortOrder: number;
  updatedAt: string;
  linkCount: number;
  priceListCount: number;
}

export interface AdminPriceItem extends PublicPriceItem {
  catalogItemId: number | null;
  sortOrder: number;
}

export interface AdminPriceList extends Omit<PublicPriceList, 'items'> {
  sortOrder: number;
  items: AdminPriceItem[];
}

export interface AdminVendorDetail extends Omit<PublicVendor, 'links' | 'priceLists'> {
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
  links: Array<PublicVendorLink & { sortOrder: number }>;
  priceLists: AdminPriceList[];
}

export interface AdminFaqItem {
  id: number;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  isPublished: boolean;
}

function safeParseJsonStringArray(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((entry): entry is string => typeof entry === 'string');
    }
  } catch {
    // Ignore malformed JSON
  }
  return [];
}

export async function getAllVendorsForAdmin(
  db: AppDatabase
): Promise<AdminVendorSummary[]> {
  const [vendorRows, linkRows, listRows] = await Promise.all([
    db.select().from(vendors).orderBy(asc(vendors.sortOrder), asc(vendors.id)),
    db.select({ id: vendorLinks.id, vendorId: vendorLinks.vendorId }).from(vendorLinks),
    db
      .select({ id: vendorPriceLists.id, vendorId: vendorPriceLists.vendorId })
      .from(vendorPriceLists),
  ]);

  const linkCounts = new Map<number, number>();
  for (const l of linkRows) {
    linkCounts.set(l.vendorId, (linkCounts.get(l.vendorId) ?? 0) + 1);
  }

  const listCounts = new Map<number, number>();
  for (const pl of listRows) {
    listCounts.set(pl.vendorId, (listCounts.get(pl.vendorId) ?? 0) + 1);
  }

  return vendorRows.map((v) => ({
    id: v.id,
    slug: v.slug,
    name: v.name,
    isActive: v.isActive,
    shipsToArgentina: v.shipsToArgentina,
    hasFreeShipping: v.hasFreeShipping,
    specialShippingBadge: v.specialShippingBadge,
    sortOrder: v.sortOrder,
    updatedAt: v.updatedAt,
    linkCount: linkCounts.get(v.id) ?? 0,
    priceListCount: listCounts.get(v.id) ?? 0,
  }));
}

export async function getVendorByIdForAdmin(
  db: AppDatabase,
  vendorId: number
): Promise<{ vendor: AdminVendorDetail | null; catalog: CatalogProductSummary[] }> {
  const [vendorRows, linkRows, listRows, catalog] = await Promise.all([
    db.select().from(vendors).where(eq(vendors.id, vendorId)),
    db
      .select()
      .from(vendorLinks)
      .where(eq(vendorLinks.vendorId, vendorId))
      .orderBy(asc(vendorLinks.sortOrder), asc(vendorLinks.id)),
    db
      .select()
      .from(vendorPriceLists)
      .where(eq(vendorPriceLists.vendorId, vendorId))
      .orderBy(asc(vendorPriceLists.sortOrder), asc(vendorPriceLists.id)),
    getCatalogProducts(db),
  ]);

  const vendor = vendorRows[0];
  if (!vendor) {
    return { vendor: null, catalog };
  }

  const catalogById = new Map(catalog.map((item) => [item.id, item]));
  const allPriceRows = await db
    .select()
    .from(vendorPrices)
    .orderBy(asc(vendorPrices.sortOrder), asc(vendorPrices.id));

  const listIds = new Set(listRows.map((l) => l.id));
  const pricesByList = new Map<
    number,
    Array<PublicPriceItem & { catalogItemId: number | null; sortOrder: number }>
  >();

  for (const price of allPriceRows) {
    if (!listIds.has(price.priceListId)) continue;
    const catalogEntry = price.catalogItemId
      ? catalogById.get(price.catalogItemId)
      : undefined;
    const bucket = pricesByList.get(price.priceListId) ?? [];
    bucket.push({
      id: price.id,
      catalogItemId: price.catalogItemId,
      catalogSlug: catalogEntry?.slug ?? null,
      catalogName: catalogEntry?.name ?? null,
      catalogAliases: catalogEntry?.aliases ?? [],
      customLabel: price.customLabel,
      valueType: price.valueType,
      amountMin: price.amountMin,
      amountMax: price.amountMax,
      displayPrice: price.displayPrice,
      sortOrder: price.sortOrder,
    });
    pricesByList.set(price.priceListId, bucket);
  }

  return {
    catalog,
    vendor: {
      id: vendor.id,
      slug: vendor.slug,
      name: vendor.name,
      isActive: vendor.isActive,
      shipsToArgentina: vendor.shipsToArgentina,
      hasFreeShipping: vendor.hasFreeShipping,
      specialShippingBadge: vendor.specialShippingBadge,
      specialShippingDetails: vendor.specialShippingDetails,
      notes: vendor.notes,
      sortOrder: vendor.sortOrder,
      updatedAt: vendor.updatedAt,
      links: linkRows.map((l) => ({
        id: l.id,
        kind: l.kind,
        label: l.label,
        url: l.url,
        accessPassword: l.accessPassword,
        sortOrder: l.sortOrder,
      })),
      priceLists: listRows.map((pl) => ({
        id: pl.id,
        regionCode: pl.regionCode,
        title: pl.title,
        currency: pl.currency,
        isPrimary: pl.isPrimary,
        shippingSummary: safeParseJsonStringArray(pl.shippingSummary),
        notes: pl.notes,
        sortOrder: pl.sortOrder,
        items: pricesByList.get(pl.id) ?? [],
      })),
    },
  };
}

export async function getAllFaqsForAdmin(
  db: AppDatabase
): Promise<AdminFaqItem[]> {
  const rows = await db
    .select()
    .from(faqs)
    .orderBy(asc(faqs.sortOrder), asc(faqs.id));

  return rows.map((row) => ({
    id: row.id,
    question: row.question,
    answer: row.answer,
    category: row.category,
    sortOrder: row.sortOrder,
    isPublished: row.isPublished,
  }));
}
