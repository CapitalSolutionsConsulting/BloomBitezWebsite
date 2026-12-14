import { defineCollection, type SchemaContext } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Content model for BloomBitez.
 *
 * Every field that carries a business fact (price, lead time, policy…) is optional and
 * must only be filled once the client has confirmed it. Components hide anything that
 * is missing instead of inventing a value.
 *
 * The collections are read only through `src/lib/content.ts`, so a CMS such as Sanity can
 * replace these local loaders later without touching any component.
 */

const imageRef = ({ image }: SchemaContext) =>
  z.object({
    src: image(),
    alt: z.string().min(1),
    /** true while the file is a labelled placeholder, not an approved client photo */
    placeholder: z.boolean().default(false),
  });

const creations = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/creations' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      eyebrow: z.string(),
      summary: z.string(),
      order: z.number().int(),
      cover: imageRef({ image }),
      hoverImage: imageRef({ image }).optional(),
      images: z.array(imageRef({ image })).default([]),
      highlights: z.array(z.string()).default([]),
      /** Only shown when confirmed by the client, e.g. "From $85". */
      startingPrice: z.string().optional(),
      /** Square service this category books, shown on the CTA. */
      bookingLabel: z.string().default('Check dates and book'),
      galleryCategory: z.enum(['wedding', 'birthday', 'holiday']),
    }),
});

const gallery = defineCollection({
  loader: file('./src/content/gallery/gallery.json'),
  schema: ({ image }) =>
    z.object({
      id: z.string(),
      /** Public design number (10+). A design may have one photo and one video, never more. */
      design: z.number().int().min(10),
      title: z.string(),
      category: z.enum(['wedding', 'birthday', 'holiday']),
      image: image(),
      alt: z.string().min(1),
      placeholder: z.boolean().default(false),
      featured: z.boolean().default(false),
      /** Instagram post this photo came from, for provenance/permission tracking. */
      source: z.url().optional(),
      postedOn: z.coerce.date().optional(),
      /** Clip name under /media (mp4 + webm); `image` is then its poster frame. */
      video: z.string().optional(),
      /** Display position in the gallery (lower first). */
      order: z.number().int().default(999),
    }),
});

const faqs = defineCollection({
  loader: file('./src/content/faqs/faqs.json'),
  schema: z.object({
    id: z.string(),
    question: z.string(),
    answer: z.string(),
    order: z.number().int(),
    /** Answers that depend on unconfirmed business details stay drafts and are not rendered. */
    status: z.enum(['draft', 'published']).default('draft'),
  }),
});

const testimonials = defineCollection({
  loader: file('./src/content/testimonials/testimonials.json'),
  schema: z.object({
    id: z.string(),
    quote: z.string(),
    name: z.string(),
    occasion: z.string().optional(),
    /** Must be true: written permission from the customer to publish. */
    approved: z.literal(true),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    /** Draft pages render with a visible "awaiting client" notice. */
    draft: z.boolean().default(false),
    updated: z.coerce.date().optional(),
  }),
});

const settings = defineCollection({
  loader: file('./src/content/settings/site.json'),
  schema: z.object({
    id: z.literal('site'),
    businessName: z.string(),
    tagline: z.string(),
    shortBio: z.string(),
    city: z.string(),
    region: z.string(),
    country: z.string(),
    instagram: z.object({ handle: z.string(), url: z.url() }),
    email: z.email().optional(),
    phone: z.string().optional(),
    serviceArea: z.string().optional(),
    /** Set only when the client confirms a public address or pickup location. */
    address: z
      .object({
        street: z.string(),
        postalCode: z.string(),
      })
      .optional(),
  }),
});

export const collections = { creations, gallery, faqs, testimonials, pages, settings };
