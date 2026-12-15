# Camisetas Directory (Astro + Cloudflare Workers + D1)

Minimalist directory of verified sportswear/football jersey sellers, catalogs, standardized/regional price tables, special shipping notes, ARS dollar exchange widget, lazy 17TRACK tracking, FAQs, and a single-admin dashboard protected by Cloudflare Zero Trust Access.

## Stack

- **Framework:** Astro 7.5 (`@astrojs/cloudflare` v15, Workers SSR)
- **Database:** Cloudflare D1 (SQLite) + Drizzle ORM + Zod
- **Styling:** Tailwind CSS v4 + CSS `light-dark()` native color-scheme tokens (`0px` borders, light/dark themes)
- **Auth (Admin):** Cloudflare Zero Trust Access + `jose` RS256 JWKS verification (no user registration)
- **Testing:** Vitest + `@astrojs/check`

## Local Development Setup

1. Install dependencies:
   ```sh
   npm install
   ```

2. Create `.dev.vars` from `.dev.vars.example` (only needed to access `/admin` locally):
   ```sh
   cp .dev.vars.example .dev.vars
   ```
   Keep `ADMIN_DEV_BYPASS=true` only in `.dev.vars` (never commit `.dev.vars`; production builds hard-disable dev bypass in `cloudflare.config.ts`).

3. Apply local D1 migrations and seed data (13 sellers excluding Ming + 15 FAQs):
   ```sh
   npm run db:migrate:local
   npm run db:seed:local
   ```

4. Start the local dev server:
   ```sh
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Astro dev server with local Cloudflare Workers/D1 simulation
- `npm run build` — Build production bundle for Cloudflare Workers
- `npm run preview` — Run Cloudflare CLI local Worker preview (`cf dev`)
- `npm test` — Run Vitest unit test suite
- `npm run check` — Run `astro check` TypeScript/Astro diagnostics
- `npm run db:generate` — Generate Drizzle SQL migrations into `migrations/`
- `npm run db:seed:gen` — Regenerate idempotent `drizzle/seed.sql` from `reference/`
- `npm run db:migrate:local` — Apply SQL migrations to local simulated D1
- `npm run db:seed:local` — Apply `drizzle/seed.sql` to local simulated D1

## Production Deployment (Cloudflare Workers + D1)

1. Authenticate with Cloudflare CLI:
   ```sh
   npx cf auth login
   ```

2. Create the remote D1 database and note the returned `uuid`:
   ```sh
   npx cf d1 create --name yupoo-tg-web-db
   ```

3. Set `CF_D1_DATABASE_ID` in your build/deploy environment to that `uuid`, then apply remote migrations:
   ```sh
   npx cf d1 migrations apply <D1_DATABASE_ID> --dir ./migrations
   ```

4. Optionally apply the initial seed to remote D1 (batches of `INSERT OR IGNORE` from `drizzle/seed.sql`), then build and deploy:
   ```sh
   npm run build
   npx cf deploy
   ```

## Protecting `/admin` Without User Registration (Cloudflare Zero Trust Access)

1. In the **Cloudflare Zero Trust** dashboard, go to **Access > Applications > Add an application > Self-hosted**.
2. Protect paths on your domain:
   - `/admin` and `/admin/*`
   - `/api/admin/*`
3. Create an **Allow** policy restricted solely to your personal email address (OTP via email or Google/GitHub login).
4. Set the Worker runtime variables/secrets for JWT verification (never commit real values):
   - `CF_ACCESS_TEAM_DOMAIN` (e.g. `https://<team>.cloudflareaccess.com`)
   - `CF_ACCESS_AUD` (Application Audience Tag from Zero Trust)
   - `ADMIN_ALLOWED_EMAIL` (exact authorized admin email)
   - Upload single secrets via `npx wrangler secret put <NAME> --name yupoo-tg-web` or configure them in `cloudflare.config.ts` / Cloudflare Dashboard.
