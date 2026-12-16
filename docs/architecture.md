# Architecture Guide: Yupoos China

Yupoos China is an SSR-first Astro 7.5 application running on Cloudflare Workers and Cloudflare D1, built to publish the authorized vendor directory, standardized price tables, and shipping guides for our Telegram group.

## Request flow

```text
Browser ──▶ src/middleware.ts (Security headers + CSP + /admin Access JWT check)
               ├── Public SSR routes (/, /vendedores/[slug], /rastreo, /dudas)
               │     └── src/db/queries.ts ──▶ Cloudflare D1 (Drizzle ORM)
               ├── /api/dolar
               │     └── Edge Cache ──▶ src/lib/dolar/rates.ts (DolarAPI, CriptoYa, Saldo.com.ar)
               └── /admin* & /api/admin/*
                     └── src/lib/security/access-auth.ts ──▶ src/db/admin-queries.ts ──▶ D1
```

Public pages emit edge-friendly cache headers via `applyPublicPageCacheHeaders` in `src/lib/cache/public-cache.ts`, while `/admin` and `/api/admin/*` responses enforce `Cache-Control: no-store, private` and `X-Robots-Tag: noindex, nofollow`.

## Data model (`src/db/schema.ts`)

| Table | Purpose | Key columns & relations |
|---|---|---|
| `product_catalog` | Canonical product types for unified search | `slug`, `name`, `category` (`jerseys`, `shorts`, `kits`, `outerwear`, `other_sports`, `extras`), `aliases` (JSON), `sort_order` |
| `vendors` | Directory sellers | `slug`, `name`, `is_active`, `ships_to_argentina`, `has_free_shipping`, `special_shipping_badge`, `special_shipping_details`, `notes`, `sort_order`, `updated_at` |
| `vendor_links` | Contact channels and Yupoo catalogs | `vendor_id` FK, `kind` (`whatsapp`, `telegram`, `catalog`, `extra_catalog`), `label`, `url`, `access_password`, `sort_order` |
| `vendor_price_lists` | Regional or global price sheets | `vendor_id` FK, `region_code` (`global`, `ar`, `latam`, `es`, `eu_us`, `co_pe`), `title`, `currency`, `is_primary`, `shipping_summary` (JSON), `notes` |
| `vendor_prices` | Individual price rows per sheet | `price_list_id` FK, `catalog_item_id` FK (nullable), `custom_label`, `value_type` (`fixed`, `range`, `surcharge`, `consult`), `amount_min`, `amount_max`, `display_price` |
| `faqs` | Published buyer reference answers | `question`, `answer`, `category`, `sort_order`, `is_published` |

## Directory search, sorting, and currency engine

- **Search & sorting (`src/lib/search/filter-vendors.ts`):** Normalizes Spanish diacritics via `normalizeSearchText`, tokenizes vendor names, notes, shipping terms, catalog names, and aliases, and supports `VendorSortMode` (`default`, `name_asc`, `price_asc`, `price_desc`). Client-side filtering in `src/pages/index.astro` mirrors server filtering and syncs `q`, `item`, `ar`, `free`, and `sort` to the URL using `history.replaceState`.
- **Exchange rates (`src/lib/dolar/rates.ts`, `src/pages/api/dolar.ts`):** Fetches `oficial`, `cripto` (`ARQ (Ex DolarApp)`), and `paypal` (`Saldo.com.ar` with net adjustment `calculatePaypalNetAdjustment()`) in parallel using `Promise.allSettled` and a 6-second timeout. Responses are cached in Cloudflare's default cache unless `x-refresh: 1` is sent.
- **Unified price formatting (`src/lib/dolar/currency.ts`):** Both SSR (`index.astro`, `[slug].astro`) and client currency switches (`DollarWidget.astro`, `[slug].astro`) share `formatBasePrice` and `convertPriceRowDisplay`. USD prices render consistently as `<amount> USD` (e.g., `7 USD`, `10–12 USD`, `+1 USD`) and convert to whole ARS (`$12.221 ARS`) using `localStorage` (`preferred-currency`) and cross-tab `storage` events, displaying an explicit fallback warning when `/api/dolar` is unavailable.

## Security and authentication

| Layer | File | Behavior |
|---|---|---|
| HTTP headers & CSP | `src/lib/security/headers.ts` | Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and strict CSP (`frame-ancestors 'none'`, `object-src 'none'`). `https://www.17track.net` and `https://t.17track.net` are allowlisted only on `/rastreo`. |
| Admin JWT guard | `src/lib/security/access-auth.ts` | Validates `Cf-Access-Jwt-Assertion` (or `CF_Authorization` cookie) against `${CF_ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs` pinned to `RS256`, matching `AUD` and `ADMIN_ALLOWED_EMAIL`. |
| Local dev bypass | `cloudflare.config.ts` | `ADMIN_DEV_BYPASS` is permitted only when `mode === 'development'`, `cf-ray` is absent, and host is `localhost` / `127.0.0.1`. Production builds hardcode `'false'`. |
| Link sanitization | `src/lib/security/url.ts` | Upgrades known catalog HTTP URLs to HTTPS during seed transformation and validates admin URL inputs via `src/lib/validation/admin-schemas.ts`. |

## Design system and accessibility

- **Matchday 90 tokens (`src/styles/global.css`):** Crisp `0px` square geometry, pitch-grid banners, CSS `light-dark()` color tokens backed by `@supports not (color: light-dark(...))` fallbacks, and `--danger-contrast` for readable alert actions in both themes.
- **Typography & asset budget (`src/layouts/BaseLayout.astro`):** Imports only `latin` subsets of Barlow Condensed (800), Plus Jakarta Sans (400/600/700), and IBM Plex Mono (400/600), preloading the primary display and body `.woff2` files and generating a static `og-image.png` + `favicon.svg`.
- **Interactive patterns:** Uses native `<dialog closedby="any">` (`ShippingGuideDialog.astro`, `EricSpecialOrdersDialog.astro`) with pointer light-dismiss fallbacks, CSS `.card-stretched-link` for native middle-click/Ctrl-click navigation, a skip link to `#main-content`, `aria-pressed` theme toggle synchronization, and `@media (pointer: coarse)` `44px` minimum touch targets.
