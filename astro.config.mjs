// @ts-check
import { defineConfig, envField, fontProviders } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';

const { PUBLIC_SITE_URL } = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: PUBLIC_SITE_URL || 'http://localhost:4321',
  trailingSlash: 'never',
  build: { format: 'file' },
  // Everything is prerendered except the form actions, which run on the Worker.
  output: 'static',
  // No server sessions are used, so don't provision a Cloudflare KV namespace for them.
  session: false,
  adapter: cloudflare({
    // Optimise images with Sharp at build time; no Cloudflare Images binding needed.
    imageService: 'compile',
  }),
  markdown: { syntaxHighlight: false },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/thanks'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  image: {
    responsiveStyles: true,
    layout: 'constrained',
  },
  // Self-hosted variable fonts (SIL OFL), served by Astro's Fonts API with metric-matched fallbacks.
  fonts: [
    {
      name: 'Fraunces',
      cssVariable: '--font-fraunces',
      provider: fontProviders.local(),
      fallbacks: ['Georgia', 'serif'],
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/fraunces-latin-standard-normal.woff2'],
            weight: '100 900',
            style: 'normal',
          },
          {
            src: ['./src/assets/fonts/fraunces-latin-standard-italic.woff2'],
            weight: '100 900',
            style: 'italic',
          },
        ],
      },
    },
    {
      name: 'Cinzel',
      cssVariable: '--font-cinzel',
      provider: fontProviders.local(),
      fallbacks: ['Trajan Pro', 'Georgia', 'serif'],
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/cinzel-latin-wght-normal.woff2'],
            weight: '400 900',
            style: 'normal',
          },
        ],
      },
    },
    {
      name: 'DM Sans',
      cssVariable: '--font-dm-sans',
      provider: fontProviders.local(),
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            src: ['./src/assets/fonts/dm-sans-latin-wght-normal.woff2'],
            weight: '100 1000',
            style: 'normal',
          },
        ],
      },
    },
  ],
  env: {
    schema: {
      PUBLIC_SITE_URL: envField.string({ context: 'client', access: 'public', optional: true }),
      PUBLIC_GA4_ID: envField.string({ context: 'client', access: 'public', optional: true }),
      PUBLIC_TURNSTILE_SITE_KEY: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
      }),
      // Bloom Bitez Square Appointments booking site. A Cloudflare build variable overrides it.
      PUBLIC_BOOKING_URL: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
        default:
          'https://book.squareup.com/appointments/2ms8f5amh8pbq2/location/L1T4Z9QWM7W1D/services',
      }),
      PUBLIC_BOOKING_WIDGET_SRC: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
      }),
      TURNSTILE_SECRET_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_TO_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_FROM_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Video consultations: Square booking webhook -> Google Calendar event with a Meet link.
      SQUARE_ACCESS_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      SQUARE_WEBHOOK_SIGNATURE_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      SQUARE_WEBHOOK_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      GOOGLE_CLIENT_ID: envField.string({ context: 'server', access: 'secret', optional: true }),
      GOOGLE_CLIENT_SECRET: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      GOOGLE_REFRESH_TOKEN: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      GOOGLE_CALENDAR_ID: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
    validateSecrets: false,
  },
  security: {
    checkOrigin: true,
    // Content Security Policy: Astro hashes its own scripts; third parties are allow-listed explicitly.
    csp: {
      scriptDirective: {
        resources: [
          "'self'",
          'https://www.googletagmanager.com', // GA4 (only after consent)
          'https://challenges.cloudflare.com', // Turnstile
          'https://app.squareup.com', // Square booking widget
          'https://*.squarecdn.com',
        ],
      },
      // Inline style attributes drive motion delays and aspect ratios.
      styleDirective: { resources: ["'self'", "'unsafe-inline'"] },
      directives: [
        "default-src 'self'",
        "img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com https://*.squarecdn.com https://*.squareup.com",
        "font-src 'self'",
        "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://challenges.cloudflare.com https://*.squareup.com",
        'frame-src https://challenges.cloudflare.com https://*.squareup.com https://*.square.site',
        "form-action 'self'",
        "base-uri 'self'",
        "object-src 'none'",
      ],
    },
  },
});
