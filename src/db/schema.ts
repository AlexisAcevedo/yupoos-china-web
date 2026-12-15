import {
  index,
  integer,
  real,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';

export const productCatalog = sqliteTable('product_catalog', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category', {
    enum: ['jerseys', 'shorts', 'kits', 'outerwear', 'other_sports', 'extras'],
  }).notNull(),
  aliases: text('aliases').notNull().default('[]'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const vendors = sqliteTable('vendors', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  shipsToArgentina: integer('ships_to_argentina', { mode: 'boolean' })
    .notNull()
    .default(true),
  hasFreeShipping: integer('has_free_shipping', { mode: 'boolean' })
    .notNull()
    .default(false),
  specialShippingBadge: text('special_shipping_badge'),
  specialShippingDetails: text('special_shipping_details'),
  notes: text('notes'),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: text('updated_at').notNull(),
});

export const vendorLinks = sqliteTable(
  'vendor_links',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    vendorId: integer('vendor_id')
      .notNull()
      .references(() => vendors.id, { onDelete: 'cascade' }),
    kind: text('kind', {
      enum: ['whatsapp', 'telegram', 'catalog', 'extra_catalog'],
    }).notNull(),
    label: text('label').notNull(),
    url: text('url').notNull(),
    accessPassword: text('access_password'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('vendor_links_vendor_id_idx').on(table.vendorId)]
);

export const vendorPriceLists = sqliteTable(
  'vendor_price_lists',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    vendorId: integer('vendor_id')
      .notNull()
      .references(() => vendors.id, { onDelete: 'cascade' }),
    regionCode: text('region_code', {
      enum: ['global', 'ar', 'latam', 'es', 'eu_us', 'co_pe'],
    }).notNull(),
    title: text('title').notNull(),
    currency: text('currency').notNull().default('USD'),
    isPrimary: integer('is_primary', { mode: 'boolean' })
      .notNull()
      .default(true),
    shippingSummary: text('shipping_summary').notNull().default('[]'),
    notes: text('notes'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('vendor_price_lists_vendor_id_idx').on(table.vendorId)]
);

export const vendorPrices = sqliteTable(
  'vendor_prices',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    priceListId: integer('price_list_id')
      .notNull()
      .references(() => vendorPriceLists.id, { onDelete: 'cascade' }),
    catalogItemId: integer('catalog_item_id').references(
      () => productCatalog.id,
      { onDelete: 'set null' }
    ),
    customLabel: text('custom_label'),
    valueType: text('value_type', {
      enum: ['fixed', 'range', 'surcharge', 'consult'],
    }).notNull(),
    amountMin: real('amount_min'),
    amountMax: real('amount_max'),
    displayPrice: text('display_price').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [
    index('vendor_prices_price_list_id_idx').on(table.priceListId),
    index('vendor_prices_catalog_item_id_idx').on(table.catalogItemId),
  ]
);

export const faqs = sqliteTable('faqs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  category: text('category').notNull().default('general'),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublished: integer('is_published', { mode: 'boolean' })
    .notNull()
    .default(true),
});
