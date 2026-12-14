/**
 * Content access layer. Components import from here, never from `astro:content` directly,
 * so the data source (local collections today, Sanity tomorrow) can change in one place.
 */
import { getCollection, getEntry, render } from 'astro:content';

export type GalleryCategory = 'wedding' | 'birthday' | 'holiday';

export const galleryCategoryLabels: Record<GalleryCategory, string> = {
  wedding: 'Wedding',
  birthday: 'Birthday',
  holiday: 'Holiday',
};

export async function getSiteSettings() {
  const entry = await getEntry('settings', 'site');
  if (!entry) throw new Error('Missing site settings (src/content/settings/site.json)');
  return entry.data;
}

export async function getCreations() {
  const items = await getCollection('creations');
  return items.sort((a, b) => a.data.order - b.data.order);
}

export async function getCreation(id: string) {
  return getEntry('creations', id);
}

export async function getGallery(category?: GalleryCategory) {
  const items = await getCollection('gallery', (item) =>
    category ? item.data.category === category : true,
  );
  assertUniqueDesigns(items);
  return items.sort(
    (a, b) =>
      a.data.order - b.data.order ||
      (b.data.postedOn?.getTime() ?? 0) - (a.data.postedOn?.getTime() ?? 0),
  );
}

/** Fails the build if a design number is reused for more than one photo or one video. */
function assertUniqueDesigns(
  items: { id: string; data: { design: number; video?: string | undefined } }[],
) {
  const seen = new Map<string, string>();
  for (const item of items) {
    const key = `${item.data.design}:${item.data.video ? 'video' : 'photo'}`;
    const prev = seen.get(key);
    if (prev)
      throw new Error(
        `Gallery design ${item.data.design} has two ${item.data.video ? 'videos' : 'photos'}: ${prev}, ${item.id}`,
      );
    seen.set(key, item.id);
  }
}

export async function getFeaturedGallery(limit = 6) {
  const items = await getGallery();
  return items.filter((item) => item.data.featured).slice(0, limit);
}

/** Only FAQs whose answers are confirmed by the client. */
export async function getPublishedFaqs() {
  const items = await getCollection('faqs', (item) => item.data.status === 'published');
  return items.sort((a, b) => a.data.order - b.data.order);
}

export async function getTestimonials() {
  return getCollection('testimonials');
}

export async function getPage(id: string) {
  const entry = await getEntry('pages', id);
  if (!entry) throw new Error(`Missing page content: ${id}`);
  const { Content } = await render(entry);
  return { ...entry.data, Content };
}

export { render };
