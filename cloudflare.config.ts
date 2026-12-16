import { bindings, defineConfig } from 'cf/config';

const LOCAL_D1_DATABASE_ID = '00000000-0000-4000-8000-000000000001';

export default defineConfig(({ mode }) => {
  const configuredD1Id = process.env.CF_D1_DATABASE_ID;
  const d1Id =
    configuredD1Id ?? (mode === 'production' ? undefined : LOCAL_D1_DATABASE_ID);

  return {
    worker: {
      name: 'yupoo-tg-web',
      compatibilityDate: '2026-12-15',
      compatibilityFlags: ['nodejs_compat'],
      entrypoint: '@astrojs/cloudflare/entrypoints/server',
      observability: {
        enabled: true,
        logs: {
          enabled: true,
          headSamplingRate: 1,
        },
        traces: {
          enabled: true,
          headSamplingRate: 0.01,
        },
      },
      env: {
        DB: bindings.d1({
          name: 'yupoo-tg-web-db',
          ...(d1Id ? { id: d1Id } : {}),
        }),
        CF_ACCESS_TEAM_DOMAIN: process.env.CF_ACCESS_TEAM_DOMAIN
          ? bindings.text(process.env.CF_ACCESS_TEAM_DOMAIN)
          : bindings.secret(),
        CF_ACCESS_AUD: process.env.CF_ACCESS_AUD
          ? bindings.text(process.env.CF_ACCESS_AUD)
          : bindings.secret(),
        ADMIN_ALLOWED_EMAIL: process.env.ADMIN_ALLOWED_EMAIL
          ? bindings.text(process.env.ADMIN_ALLOWED_EMAIL)
          : bindings.secret(),
        ADMIN_DEV_BYPASS:
          mode === 'development'
            ? process.env.ADMIN_DEV_BYPASS
              ? bindings.text(process.env.ADMIN_DEV_BYPASS)
              : bindings.secret()
            : bindings.text('false'),
      },
    },
  };
});
