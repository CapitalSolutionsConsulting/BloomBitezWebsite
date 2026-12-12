/**
 * JSON-LD builders. LocalBusiness/Bakery data is emitted only from confirmed settings:
 * a street address is required before the Bakery type is used.
 */
type Settings = Awaited<ReturnType<typeof import('./content').getSiteSettings>>;

export function organizationSchema(settings: Settings, site: URL) {
  const base = {
    '@context': 'https://schema.org',
    '@id': new URL('/#business', site).href,
    name: settings.businessName,
    description: settings.shortBio,
    url: site.href,
    sameAs: [settings.instagram.url],
    areaServed: { '@type': 'City', name: `${settings.city}, ${settings.region}` },
    ...(settings.email ? { email: settings.email } : {}),
    ...(settings.phone ? { telephone: settings.phone } : {}),
  };
  if (settings.address) {
    return {
      ...base,
      '@type': 'Bakery',
      address: {
        '@type': 'PostalAddress',
        streetAddress: settings.address.street,
        postalCode: settings.address.postalCode,
        addressLocality: settings.city,
        addressRegion: settings.region,
        addressCountry: settings.country,
      },
    };
  }
  return { ...base, '@type': 'Organization' };
}

export function websiteSchema(settings: Settings, site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: settings.businessName,
    url: site.href,
    publisher: { '@id': new URL('/#business', site).href },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[], site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: new URL(item.path, site).href,
    })),
  };
}

export function faqSchema(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}
