# Guía de Arquitectura: Yupoos China

Yupoos China es una aplicación Astro 7.5 con renderizado en servidor (SSR) ejecutada sobre Cloudflare Workers y Cloudflare D1, diseñada para publicar el directorio de vendedores autorizados, las tablas estandarizadas de precios y las guías de envío de nuestro grupo de Telegram.

## Flujo de solicitudes

```text
Navegador ──▶ src/middleware.ts (Cabeceras de seguridad + CSP + verificación JWT Access en /admin)
                 ├── Rutas públicas SSR (/, /vendedores/[slug], /rastreo, /dudas)
                 │     └── src/db/queries.ts ──▶ Cloudflare D1 (Drizzle ORM)
                 ├── /api/dolar
                 │     └── Caché en el borde ──▶ src/lib/dolar/rates.ts (DolarAPI, CriptoYa, Saldo.com.ar)
                 └── /admin* y /api/admin/*
                       └── src/lib/security/access-auth.ts ──▶ src/db/admin-queries.ts ──▶ D1
```

Las páginas públicas emiten cabeceras aptas para caché en el borde mediante `applyPublicPageCacheHeaders` en `src/lib/cache/public-cache.ts`, mientras que todas las respuestas bajo `/admin` y `/api/admin/*` fuerzan `Cache-Control: no-store, private` y `X-Robots-Tag: noindex, nofollow`.

## Modelo de datos (`src/db/schema.ts`)

| Tabla | Propósito | Columnas y relaciones principales |
|---|---|---|
| `product_catalog` | Productos canónicos para unificar búsquedas y filtros | `slug`, `name`, `category` (`jerseys`, `shorts`, `kits`, `outerwear`, `other_sports`, `extras`), `aliases` (JSON), `sort_order` |
| `vendors` | Vendedores del directorio | `slug`, `name`, `is_active`, `ships_to_argentina`, `has_free_shipping`, `special_shipping_badge`, `special_shipping_details`, `notes`, `sort_order`, `updated_at` |
| `vendor_links` | Canales de contacto y catálogos Yupoo | FK `vendor_id`, `kind` (`whatsapp`, `telegram`, `catalog`, `extra_catalog`), `label`, `url`, `access_password`, `sort_order` |
| `vendor_price_lists` | Listas de precios regionales o globales | FK `vendor_id`, `region_code` (`global`, `ar`, `latam`, `es`, `eu_us`, `co_pe`), `title`, `currency`, `is_primary`, `shipping_summary` (JSON), `notes` |
| `vendor_prices` | Filas individuales de precios por lista | FK `price_list_id`, FK `catalog_item_id` (opcional), `custom_label`, `value_type` (`fixed`, `range`, `surcharge`, `consult`), `amount_min`, `amount_max`, `display_price` |
| `faqs` | Respuestas publicadas en la sección de dudas | `question`, `answer`, `category`, `sort_order`, `is_published` |

## Búsqueda, ordenamiento y motor de conversión

- **Búsqueda y ordenamiento (`src/lib/search/filter-vendors.ts`):** Normaliza acentos y diacríticos mediante `normalizeSearchText`, tokeniza nombres, notas, condiciones de envío, productos del catálogo y alias, y soporta `VendorSortMode` (`default`, `name_asc`, `price_asc`, `price_desc`). El filtrado en cliente dentro de `src/pages/index.astro` replica la lógica del servidor y sincroniza los parámetros `q`, `item`, `ar`, `free` y `sort` en la URL con `history.replaceState`.
- **Cotizaciones del dólar (`src/lib/dolar/rates.ts`, `src/pages/api/dolar.ts`):** Consulta en paralelo `oficial`, `cripto` (`ARQ (Ex DolarApp)`) y `paypal` (`Saldo.com.ar` con ajuste neto `calculatePaypalNetAdjustment()`) usando `Promise.allSettled` y un tiempo límite de 6 segundos. Las respuestas se almacenan en la caché predeterminada de Cloudflare salvo que la solicitud incluya `x-refresh: 1`.
- **Formato unificado de precios (`src/lib/dolar/currency.ts`):** Tanto el renderizado SSR (`index.astro`, `[slug].astro`) como los selectores de moneda en cliente (`DollarWidget.astro`, `[slug].astro`) comparten `formatBasePrice` y `convertPriceRowDisplay`. Los importes en USD se muestran de forma uniforme como `<monto> USD` (por ejemplo, `7 USD`, `10–12 USD`, `+1 USD`) y se convierten a pesos argentinos enteros (`$12.221 ARS`) con persistencia en `localStorage` (`preferred-currency`) y sincronización entre pestañas mediante eventos `storage`, mostrando un aviso explícito si `/api/dolar` no está disponible.

## Seguridad y autenticación

| Capa | Archivo | Comportamiento |
|---|---|---|
| Cabeceras HTTP y CSP | `src/lib/security/headers.ts` | Configura `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` y una CSP estricta (`frame-ancestors 'none'`, `object-src 'none'`). Los orígenes `https://www.17track.net` y `https://t.17track.net` se habilitan únicamente en `/rastreo`. |
| Guardia JWT de administración | `src/lib/security/access-auth.ts` | Valida el encabezado `Cf-Access-Jwt-Assertion` (o la cookie `CF_Authorization`) contra `${CF_ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs` fijando el algoritmo `RS256` y verificando coincidencia exacta con `AUD` y `ADMIN_ALLOWED_EMAIL`. |
| Bypass solo en desarrollo local | `cloudflare.config.ts` | `ADMIN_DEV_BYPASS` solo se permite cuando `mode === 'development'`, no existe `cf-ray` y el host es `localhost` o `127.0.0.1`. En compilaciones de producción se fija de forma inmutable en `'false'`. |
| Saneamiento de enlaces | `src/lib/security/url.ts` | Actualiza enlaces HTTP conocidos de catálogos a HTTPS durante la generación de semillas y valida las URL ingresadas en el panel mediante `src/lib/validation/admin-schemas.ts`. |

## Sistema de diseño y accesibilidad

- **Tokens *Matchday 90* (`src/styles/global.css`):** Geometría recta de `0px`, encabezados con grilla de cancha, variables de color `light-dark()` con respaldo `@supports not (color: light-dark(...))` para navegadores anteriores, y token `--danger-contrast` para asegurar contraste legible en acciones destructivas en modo oscuro y claro.
- **Tipografía y presupuesto de recursos (`src/layouts/BaseLayout.astro`):** Importa únicamente el subconjunto `latin` de Barlow Condensed (800), Plus Jakarta Sans (400/600/700) e IBM Plex Mono (400/600), precargando los archivos `.woff2` principales de display y cuerpo junto con `public/favicon.svg` y `public/og-image.png`.
- **Patrones interactivos y accesibilidad:** Emplea elementos nativos `<dialog closedby="any">` (`ShippingGuideDialog.astro`, `EricSpecialOrdersDialog.astro`) con respaldo de cierre por clic externo, el patrón CSS `.card-stretched-link` para habilitar apertura nativa en pestaña nueva con clic central o `Ctrl`/`Cmd`+clic, enlace de salto a `#main-content`, sincronización de `aria-pressed` y `aria-label` en el selector de tema, y áreas táctiles mínimas de `44px` bajo `@media (pointer: coarse)`.
