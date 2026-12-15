import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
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
      }),
    },
  },
});
