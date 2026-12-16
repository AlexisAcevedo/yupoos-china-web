# Yupoos China

**Yupoos China** is an informational web directory created to showcase the **authorized sportswear and football jersey vendors from our Telegram group**. It gives group members one reliable place to browse Yupoo catalogs, compare standardized USD/ARS price tables, check shipping methods (EMS, Golden Box courier, free shipping thresholds), track packages, and review FAQs without intermediaries or direct sales.

> [!NOTE]
> This site is strictly informational—it does not process payments or intermediate purchases between buyers and vendors.

## Quick start

1. **Install dependencies:**
   ```sh
   npm install
   ```

2. **Configure local environment (only needed for `/admin`):**
   ```sh
   cp .dev.vars.example .dev.vars
   ```
   Keep `ADMIN_DEV_BYPASS=true` only inside `.dev.vars` (never commit `.dev.vars`; production builds hard-disable dev bypass in [cloudflare.config.ts](cloudflare.config.ts)).

3. **Apply local D1 migrations and seed data:**
   ```sh
   npm run db:migrate:local
   npm run db:seed:local
   ```

4. **Start the local development server:**
   ```sh
   npm run dev
   ```

## Routes and features

| Route | Purpose | Key capabilities |
|---|---|---|
| `/` | Authorized vendor directory | Live ARS/USD currency switcher, search, standard product & shipping filters, URL-synced sorting (`Nombre`, `Menor precio`, `Mayor precio`), stretched-link vendor cards, WhatsApp/Telegram CTAs, shipping guide modal |
| `/vendedores/[slug]` | Vendor price & contact sheet | Contact buttons + Yupoo catalogs (with copyable access passwords), primary & regional price tables (`7 USD` / live ARS conversion), shipping summary, last-updated date, Eric special-orders tutorial dialog, 404 recovery suggestions |
| `/rastreo` | Package tracking | On-demand 17TRACK embed (strictly scoped CSP) + direct links to Correo Argentino OIDN and ePago |
| `/dudas` | Frequently asked questions | Category filter chips (`Envíos y Aduana`, `Productos y Talles`, `Pagos`, `General`, `Legal`) and instant keyword search |
| `/api/dolar` | ARS exchange-rate proxy | Fetches `Oficial` (DolarAPI), `ARQ / Ex DolarApp` (CriptoYa), and net `PayPal` (Saldo.com.ar) with 6s timeouts and edge cache |
| `/admin*` | Single-admin dashboard | Protected by Cloudflare Zero Trust Access; drag-and-drop/keyboard vendor reordering (`PATCH /api/admin/vendors`), vendor/link/price/catalog/FAQ CRUD |

## Stack and architecture

- **Framework:** Astro 7.5 (`output: 'server'`, `@astrojs/cloudflare` v15 Workers SSR)
- **Database:** Cloudflare D1 (SQLite) + Drizzle ORM + Zod validation
- **Styling:** Tailwind CSS v4 + Matchday 90 design tokens (`light-dark()` with `@supports` fallback, latin-only `@fontsource` preloads)
- **Auth (Admin):** Cloudflare Zero Trust Access + `jose` RS256 JWKS verification
- **Testing:** Vitest + `@astrojs/check`

See [docs/architecture.md](docs/architecture.md) for the database schema, currency engine, CSP/security model, and design-system details.

## Scripts

| Command | Action |
|---|---|
| `npm run dev` | Start Astro dev server with local Cloudflare Workers/D1 simulation |
| `npm run build` | Build production Worker bundle into `.cloudflare/` / `dist/` |
| `npm run preview` | Run Cloudflare CLI local Worker preview (`cf dev`) |
| `npm test` | Run Vitest unit test suite |
| `npm run check` | Run `astro check` TypeScript and Astro diagnostics |
| `npm run db:generate` | Generate Drizzle SQL migrations into `migrations/` |
| `npm run db:seed:gen` | Regenerate `drizzle/seed.sql` from local `reference/` JSON (if present) |
| `npm run db:migrate:local` | Apply SQL migrations to local simulated D1 |
| `npm run db:seed:local` | Apply `drizzle/seed.sql` to local simulated D1 |

## Production deployment (Cloudflare Workers + D1)

1. Authenticate with Cloudflare CLI and create the D1 database:
   ```sh
   npx cf auth login
   npx cf d1 create --name yupoo-tg-web-db
   ```
2. Set `CF_D1_DATABASE_ID` in your build/deploy environment to the returned UUID and apply remote migrations:
   ```sh
   npx cf d1 migrations apply <D1_DATABASE_ID> --dir ./migrations
   ```
3. Optionally seed remote D1 from `drizzle/seed.sql`, then build and deploy:
   ```sh
   npm run build
   npx cf deploy
   ```

## Protecting `/admin` with Cloudflare Zero Trust Access

1. In **Cloudflare Zero Trust > Access > Applications > Add an application > Self-hosted**, protect `/admin`, `/admin/*`, and `/api/admin/*`.
2. Create an **Allow** policy restricted solely to your authorized admin email address.
3. Configure the Worker runtime secrets (never commit real values):
   - `CF_ACCESS_TEAM_DOMAIN` (e.g., `https://<team>.cloudflareaccess.com`)
   - `CF_ACCESS_AUD` (Application Audience Tag)
   - `ADMIN_ALLOWED_EMAIL` (exact authorized admin email)
   - Upload secrets via `npx wrangler secret put <NAME> --name yupoo-tg-web` or configure them in the Cloudflare Dashboard.

## Verification checklist

- [ ] `npm test` passes all unit suites
- [ ] `npm run check` reports `0 errors`, `0 warnings`, `0 hints`
- [ ] `npm run build` completes cleanly for `@astrojs/cloudflare`
