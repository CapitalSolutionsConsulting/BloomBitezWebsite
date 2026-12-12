# Bloom Bitez website

The brand website for **Bloom Bitez**, an Ottawa studio making floral cupcakes and custom cakes. It is built with Astro and deployed to Cloudflare Workers. Customers book a date and pay a deposit through Square Appointments.

> **Status:** the build is complete. Photos and videos come from the client's Google Photos album; **labelled placeholders** remain only where copy or business details are still missing. See [Before launch](#before-launch-client-checklist).

## Stack

| Concern              | Choice                                                                                                           |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Framework            | Astro 7 (static output; only the form actions run on the Worker)                                                 |
| Language             | TypeScript, `astro/tsconfigs/strictest`                                                                          |
| Styling              | Tailwind CSS 4 (`@tailwindcss/vite`), design tokens in `src/styles/global.css`                                   |
| Hosting              | Cloudflare Workers via `@astrojs/cloudflare`, configured in `cloudflare.config.ts` and managed with the `cf` CLI |
| Forms                | Astro Actions, Zod (`astro/zod`), Cloudflare Turnstile, Resend, delivered to a Zoho Mail inbox                   |
| Booking and deposits | Square Appointments (Free plan), linked or embedded on `/book`                                                   |
| Content              | Astro Content Collections with Zod schemas, read through `src/lib/content.ts`                                    |
| Images               | `astro:assets` builds responsive AVIF and WebP at build time (`imageService: 'compile'`)                         |
| Fonts                | Fraunces and DM Sans (SIL OFL), self-hosted through the Astro Fonts API                                          |
| SEO                  | `@astrojs/sitemap`, `robots.txt`, canonical URLs, Open Graph, JSON-LD                                            |
| Analytics            | GA4 with Consent Mode v2. Nothing loads until the visitor accepts                                                |

## Getting started

Requires **Node 22.12+**.

```bash
npm install
cp .env.example .env            # public values used at build time
cp .dev.vars.example .dev.vars  # secrets for the local Worker (form delivery)
npm run dev                     # http://localhost:4321
```

| Script                            | What it does                                                 |
| --------------------------------- | ------------------------------------------------------------ |
| `npm run dev`                     | Dev server, running on Cloudflare's `workerd` runtime        |
| `npm run check`                   | `astro check`: TypeScript and template diagnostics           |
| `npm run build`                   | Type-check, then production build                            |
| `npm run preview`                 | Build, then serve the production output locally on `workerd` |
| `npm run format` / `format:check` | Prettier, with the Astro plugin                              |
| `npm run cf-typegen`              | Generate Worker binding types                                |
| `npm run deploy`                  | Build and deploy to Cloudflare with `cf deploy`              |

## Project structure

```
src/
  actions/index.ts          Astro Actions: enquiry + contact (Zod, Turnstile, Resend)
  assets/
    fonts/                  Self-hosted variable fonts + OFL licences
    photos/                 Client photos (2560 px masters from the Google Photos album) and video posters
  components/
    booking/BookingEmbed    Square calendar (link + on-demand widget)
    brand/                  Logo (placeholder wordmark), BlossomMark motif
    forms/                  FormShell, Field, EnquiryForm, ContactForm
    gallery/GalleryGrid     Filterable masonry gallery + <dialog> lightbox
    layout/                 SEO, SiteHeader, SiteFooter, Analytics (consent)
    media/BloomImage        Responsive <Picture> with reveal/parallax/hover-swap motion
    sections/               Hero, cards, split features, steps, FAQ, CTA, Instagram strip
    ui/                     Button, Placeholder
  content/                  Content collection data (see below)
  content.config.ts         Zod schemas for every collection
  layouts/BaseLayout.astro
  lib/
    content.ts              The ONLY module that reads collections (CMS-swap boundary)
    schema.ts               JSON-LD builders
    server/                 Turnstile verification, email rendering/sending
    site.ts                 Navigation
  pages/                    /, /creations, /weddings, /gallery, /about, /book, /contact,
                            /policies, /privacy, 404, robots.txt
  styles/global.css         Tailwind + design tokens + motion
cloudflare.config.ts        Worker name, compatibility date, secret declarations
public/_headers             Security headers (merged with Astro's cache headers)
```

## Editing content

All copy and business facts live in `src/content/`, not in components.

| Collection     | File(s)                          | Notes                                                                                                                                                           |
| -------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `settings`     | `settings/site.json`             | Name, bio, city, Instagram. Add `email`, `phone`, `serviceArea` and `address` once confirmed. Adding `address` switches the JSON-LD to `Bakery` (LocalBusiness) |
| `creations`    | `creations/*.md`                 | The three menu categories. Set `startingPrice` (e.g. `"From $85"`) only once it's confirmed, otherwise a "Pricing to confirm" placeholder shows                 |
| `gallery`      | `gallery/gallery.json`           | Each photo has a category, alt text, `featured` flag and the source Instagram post                                                                              |
| `faqs`         | `faqs/faqs.json`                 | Only `status: "published"` answers render. Drafts hold the questions waiting for client answers                                                                 |
| `testimonials` | `testimonials/testimonials.json` | Empty until the client provides testimonials **with customer permission** (`approved: true` is required by the schema)                                          |
| `pages`        | `pages/*.md`                     | About, booking policy and privacy policy. `draft: true` shows a visible "awaiting client" notice                                                                |

**Videos:** short silent clips live in `public/media/` as WebM (VP9) plus MP4 (H.264) at 1080 px wide, with a 720 px hero variant for phones. Re-encode new clips with ffmpeg the same way (no audio, `-movflags +faststart`).

**Adding photos:** put the original high-resolution file in `src/assets/` (for example `src/assets/photos/peony-wedding.jpg`), point the matching entry at it, and set `placeholder: false`. Astro generates every size and format automatically. Use the original phone files, not Instagram downloads: Instagram copies are about 1080 px wide and look soft on large screens.

**Replacing the logo:** `src/components/brand/Logo.astro` is a typeset stand-in. Swap in the client's SVG when it arrives.

**Future CMS (Sanity):** components only call the functions in `src/lib/content.ts`. To move to Sanity, re-implement those functions (or use a Sanity content loader) with the same return shapes. No component changes are needed.

## Environment variables

See `.env.example`. Public values (`PUBLIC_*`) are read at build time. Secrets are read at runtime by the Worker and are declared with `astro:env` in `astro.config.mjs` and in `cloudflare.config.ts`.

| Variable                    | Where  | Purpose                                                                                  |
| --------------------------- | ------ | ---------------------------------------------------------------------------------------- |
| `PUBLIC_SITE_URL`           | build  | Production origin for canonical URLs, sitemap and OG images                              |
| `PUBLIC_GA4_ID`             | build  | GA4 measurement ID. Leave empty to disable analytics                                     |
| `PUBLIC_TURNSTILE_SITE_KEY` | build  | Turnstile widget key                                                                     |
| `PUBLIC_BOOKING_URL`        | build  | Square Appointments booking page                                                         |
| `PUBLIC_BOOKING_WIDGET_SRC` | build  | Optional Square booking widget script URL                                                |
| `TURNSTILE_SECRET_KEY`      | secret | Server-side Turnstile verification                                                       |
| `RESEND_API_KEY`            | secret | Resend API key (sending access only)                                                     |
| `CONTACT_TO_EMAIL`          | secret | The client's Zoho Mail inbox                                                             |
| `CONTACT_FROM_EMAIL`        | secret | For example `Bloom Bitez Website <hello@yourdomain.com>`, on a domain verified in Resend |

For local testing, Cloudflare publishes Turnstile [test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) (site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`).

## Service setup

### Square Appointments (booking calendar and deposits)

1. The client creates a Square account (Free Appointments plan) in her own name. This keeps payouts and customer data hers.
2. Create services such as _Custom cake deposit_, _Cupcake order deposit_ and _Wedding consultation_. Set each service's prepayment or deposit amount, and set business hours and blocked dates.
3. Decide whether bookings confirm instantly or need her approval.
4. Copy the **booking site URL** into `PUBLIC_BOOKING_URL`. Optionally copy the booking widget script URL into `PUBLIC_BOOKING_WIDGET_SRC`, which loads only when a visitor clicks "Show the calendar". If the widget uses domains other than `app.squareup.com` / `*.squarecdn.com`, add them to `security.csp` in `astro.config.mjs`.
5. Online card fee in Canada: 2.8% + 30¢ per payment. Automatic no-show fees require Square's paid Plus plan.

### Resend and Zoho Mail

1. Create a Resend account and add the sending domain. Add the DNS records Resend shows in Cloudflare DNS, next to Zoho Mail's MX and SPF records. Resend normally puts its records on a `send.` subdomain, so they don't clash with Zoho's records on the root domain. If two SPF records ever end up on the same name, merge them into one TXT record.
2. Create an API key with sending access only, and store it as `RESEND_API_KEY`.
3. Set `CONTACT_TO_EMAIL` to the Zoho inbox. Customer emails are set as `reply-to`, so replying from Zoho answers the customer.

### Cloudflare

1. Add the domain to Cloudflare and point the registrar's nameservers to Cloudflare.
2. **Workers Builds (Git integration):** works with Cloudflare's default settings. `wrangler.jsonc` points `npx wrangler deploy` at the Astro build output and runs `npm run build` first. Add the `PUBLIC_*` values as **build variables** and the secrets as **variables and secrets** on the Worker. Alternatively, set Build command `npx cf build` and Deploy command `npx cf deploy --prebuilt`. To deploy by hand, run `npx cf login`, then `npm run deploy`. If you change the name, compatibility date or flags, update both `cloudflare.config.ts` and `wrangler.jsonc`. Attach the custom domain to the Worker in the dashboard (Workers → bloombitezwebsite → Domains & Routes).
3. Set the secrets: `npx cf workers secrets update` (or in the dashboard) for `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL` and `CONTACT_FROM_EMAIL`.
4. Turnstile: create a widget for the production domain to get the site and secret keys.
5. Recommended security settings: SSL/TLS **Full (strict)**, **Always Use HTTPS**, Bot Fight Mode on, and a WAF **rate-limiting rule** on `/_actions/*` (for example 5 requests per minute per IP).

### Google Analytics 4 and Search Console

- Create a GA4 property and web stream, and set `PUBLIC_GA4_ID`.
- Search Console: add a **Domain property** and verify it with the TXT record in Cloudflare DNS. Then submit `https://<domain>/sitemap-index.xml`.

## Quality checks (run 12 Dec 2026)

| Check                             | Result                                                                                                                                                                                                                                                                 |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `astro check`                     | 0 errors, 0 warnings, 0 hints (46 files)                                                                                                                                                                                                                               |
| `astro build`                     | Passes. 10 static pages, sitemap, robots.txt, Worker for actions                                                                                                                                                                                                       |
| Lighthouse mobile (local preview) | Home 100/100/100/100 · Gallery 98/100/100/100 · Weddings 100/100/100/100 · Book 100/100/96/100 (performance / accessibility / best practices / SEO). Book's 96 comes from the Turnstile script being blocked by the test machine's network                             |
| Responsive                        | 375, 820, 1440 and 1920 px: no horizontal overflow on any page                                                                                                                                                                                                         |
| Accessibility (scripted)          | One `h1` per page, no images without alt text, no unlabelled inputs, no skipped heading levels. Mobile menu keyboard focus and Escape work. Gallery lightbox opens, uses arrow keys and closes with Escape. Reduced motion shows all content                           |
| Forms                             | Client validation shows inline errors and focuses the first invalid field. Server Zod validation returns field errors. Honeypot and too-fast submissions are silently dropped. Cross-origin POSTs are rejected (403). A missing configuration returns a friendly error |
| CSP                               | No CSP violations in the browser console with GA4 and Turnstile enabled                                                                                                                                                                                                |

**Not tested here:** live Turnstile verification and Resend delivery (no network access to those services from the build machine, and no real keys), the Square widget (needs the client's account), and a deployed Cloudflare run. Test all of these on a staging deploy before launch.

## Before launch: client checklist

- [ ] Logo as SVG, plus exact brand colours if available
- [x] Original photos from the client's Google Photos album (Dec 2026)
- [ ] Confirm the two vintage Lambeth cakes may be shown under Weddings
- [ ] Owner portrait for the About page (a cake close-up stands in)
- [ ] Optional: short phone videos of piping, for the home hero (`HeroReveal` accepts `video`)
- [ ] Owner name and story for About, plus a portrait
- [ ] Product details: sizes, servings, flavours, fillings, dietary and allergen statement, starting prices (optional)
- [ ] Lead times, pickup location or area, delivery options
- [ ] Deposit amounts and the booking and cancellation policy (`src/content/pages/policies.md`)
- [ ] Privacy policy review (`src/content/pages/privacy.md`)
- [ ] Approved testimonials, with customer permission
- [ ] Business email (Zoho), and phone if it should be public
- [ ] Square account and booking URL
- [ ] Domain, and Cloudflare account access
- [ ] Resend account and verified domain, and the Zoho receiving address
- [ ] Turnstile site and secret keys
- [ ] GA4 measurement ID, and Search Console verification
- [ ] Review the headline and marketing copy (for example "Cakes that bloom on the table"), which was written for the brand and needs client approval
