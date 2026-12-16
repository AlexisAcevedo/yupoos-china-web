# Yupoos China

**Yupoos China** es un directorio web informativo creado para mostrar los **vendedores autorizados de camisetas de fútbol y ropa deportiva de nuestro grupo de Telegram**. Ofrece a los integrantes del grupo un único lugar confiable para consultar catálogos de Yupoo, comparar tablas estandarizadas de precios en USD y ARS, revisar condiciones de envío (EMS, courier Golden Box y envíos gratuitos), realizar seguimiento de paquetes y consultar dudas frecuentes sin intermediación ni venta directa.

> [!NOTE]
> Este sitio es estrictamente informativo: no procesa pagos ni intermedia compras entre compradores y vendedores.

## Inicio rápido

1. **Instalar dependencias:**
   ```sh
   npm install
   ```

2. **Configurar el entorno local (solo necesario para acceder a `/admin`):**
   ```sh
   cp .dev.vars.example .dev.vars
   ```
   Mantenga `ADMIN_DEV_BYPASS=true` únicamente dentro de `.dev.vars` (nunca suba `.dev.vars` al repositorio; los builds de producción deshabilitan este bypass de forma estricta en [cloudflare.config.ts](cloudflare.config.ts)).

3. **Aplicar migraciones y cargar los datos iniciales en D1 local:**
   ```sh
   npm run db:migrate:local
   npm run db:seed:local
   ```

4. **Iniciar el servidor de desarrollo local:**
   ```sh
   npm run dev
   ```

## Rutas y funcionalidades

| Ruta | Propósito | Capacidades principales |
|---|---|---|
| `/` | Directorio de vendedores autorizados | Selector de moneda USD/ARS en vivo, búsqueda, filtros por producto estándar y envío, ordenamiento sincronizado en URL (`Nombre`, `Menor precio`, `Mayor precio`), tarjetas con enlace completo (*stretched-link*), botones de WhatsApp/Telegram y modal con guía de envíos |
| `/vendedores/[slug]` | Ficha de precios y contacto | Enlaces de contacto y catálogos Yupoo (con botón para copiar contraseñas de acceso), tablas de precios principales y regionales (`7 USD` y conversión a ARS), resumen de envíos, fecha de última actualización, modal de pedidos especiales de Eric y recuperación en 404 con buscador y vendedores sugeridos |
| `/rastreo` | Seguimiento de envíos | Visor de 17TRACK cargado bajo demanda (CSP acotada por ruta) y accesos directos a Correo Argentino (OIDN y ePago) |
| `/dudas` | Preguntas frecuentes | Filtros por categoría (`Envíos y Aduana`, `Productos y Talles`, `Pagos`, `General`, `Legal`) y búsqueda instantánea por palabras clave |
| `/api/dolar` | Proxy de cotizaciones ARS | Consulta `Oficial` (DolarAPI), `ARQ / Ex DolarApp` (CriptoYa) y `PayPal` neto (Saldo.com.ar) con tiempo límite de 6 s y caché en el borde |
| `/admin*` | Panel único de administración | Protegido mediante Cloudflare Zero Trust Access; reordenamiento de tarjetas por arrastrar y soltar o teclado (`PATCH /api/admin/vendors`) y CRUD completo de vendedores, enlaces, listas de precios, catálogo estándar y dudas |

## Stack y arquitectura

- **Framework:** Astro 7.5 (`output: 'server'`, `@astrojs/cloudflare` v15 sobre Workers SSR)
- **Base de datos:** Cloudflare D1 (SQLite) + Drizzle ORM + validación con Zod
- **Estilos:** Tailwind CSS v4 + tokens de diseño *Matchday 90* (`light-dark()` con respaldo `@supports` y fuentes `@fontsource` limitadas al subconjunto `latin` con precarga)
- **Autenticación (`/admin`):** Cloudflare Zero Trust Access + verificación JWT RS256 con `jose` (JWKS)
- **Pruebas:** Vitest + `@astrojs/check`

Consulte [docs/architecture.md](docs/architecture.md) para ver el detalle del esquema de base de datos, el motor de precios y moneda, el modelo de seguridad/CSP y las decisiones de diseño y accesibilidad.

## Comandos disponibles

| Comando | Acción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo de Astro con simulación local de Cloudflare Workers y D1 |
| `npm run build` | Compila el paquete de producción del Worker en `.cloudflare/` / `dist/` |
| `npm run preview` | Ejecuta la vista previa local del Worker mediante Cloudflare CLI (`cf dev`) |
| `npm test` | Ejecuta la suite de pruebas unitarias con Vitest |
| `npm run check` | Ejecuta el diagnóstico de TypeScript y Astro (`astro check`) |
| `npm run db:generate` | Genera las migraciones SQL de Drizzle en `migrations/` |
| `npm run db:seed:gen` | Regenera `drizzle/seed.sql` a partir de archivos JSON locales en `reference/` (si están presentes) |
| `npm run db:migrate:local` | Aplica las migraciones SQL a la base de datos D1 local |
| `npm run db:seed:local` | Carga `drizzle/seed.sql` en la base de datos D1 local |

## Despliegue en producción (Cloudflare Workers + D1)

1. Autentíquese con Cloudflare CLI y cree la base de datos D1 remota:
   ```sh
   npx cf auth login
   npx cf d1 create --name yupoo-tg-web-db
   ```
2. Defina `CF_D1_DATABASE_ID` en el entorno de compilación/despliegue con el UUID obtenido y aplique las migraciones remotas:
   ```sh
   npx cf d1 migrations apply <D1_DATABASE_ID> --dir ./migrations
   ```
3. De forma opcional, cargue los datos iniciales en D1 remoto desde `drizzle/seed.sql`, luego compile y despliegue:
   ```sh
   npm run build
   npx cf deploy
   ```

## Protección de `/admin` con Cloudflare Zero Trust Access

1. En **Cloudflare Zero Trust > Access > Applications > Add an application > Self-hosted**, proteja las rutas `/admin`, `/admin/*` y `/api/admin/*`.
2. Cree una política **Allow** restringida exclusivamente a su dirección de correo de administrador autorizada.
3. Configure las variables y secretos del Worker en producción (nunca suba valores reales al repositorio):
   - `CF_ACCESS_TEAM_DOMAIN` (por ejemplo, `https://<team>.cloudflareaccess.com`)
   - `CF_ACCESS_AUD` (*Application Audience Tag* de Zero Trust)
   - `ADMIN_ALLOWED_EMAIL` (correo electrónico exacto del administrador autorizado)
   - Cargue los secretos con `npx wrangler secret put <NOMBRE> --name yupoo-tg-web` o desde el panel de Cloudflare.

## Lista de verificación

- [ ] `npm test` aprueba todas las pruebas unitarias
- [ ] `npm run check` finaliza con `0 errors`, `0 warnings` y `0 hints`
- [ ] `npm run build` compila correctamente para `@astrojs/cloudflare`
