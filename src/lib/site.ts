export const navigation = [
  { href: '/creations', label: 'Creations' },
  { href: '/weddings', label: 'Weddings' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
] as const;

export const bookCta = { href: '/book', label: 'Book your date' } as const;

/** Normalise a path for "current page" checks. */
export function isCurrent(pathname: string, href: string) {
  const clean = pathname.replace(/\/$/, '') || '/';
  return clean === href || (href !== '/' && clean.startsWith(`${href}/`));
}
