import { bindings, defineConfig } from 'cf/config';

/**
 * Cloudflare Worker configuration (read by @astrojs/cloudflare and the `cf` CLI).
 *
 * Secrets are declared here but never stored here:
 *   - local development: put values in `.dev.vars` (see `.dev.vars.example`)
 *   - production: `npx cf workers secrets update` (or the Cloudflare dashboard)
 */
export default defineConfig({
  worker: {
    name: 'bloombitez-website',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: '@astrojs/cloudflare/entrypoints/server',
    observability: { enabled: true },
    env: {
      ASSETS: bindings.assets(),
      TURNSTILE_SECRET_KEY: bindings.secret(),
      RESEND_API_KEY: bindings.secret(),
      CONTACT_TO_EMAIL: bindings.secret(),
      CONTACT_FROM_EMAIL: bindings.secret(),
    },
  },
});
