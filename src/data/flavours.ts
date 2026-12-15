/** Cake flavours confirmed by Bloom Bitez (December 2026). Names are the studio's own menu names. */
export interface Flavour {
  name: string;
  base: string;
  description: string;
}

export const flavours: Flavour[] = [
  {
    name: 'Vanilla Petal',
    base: 'Vanilla',
    description:
      'Our classic vanilla cake: soft, moist and timeless. Also available as French vanilla, with a richer, deeper vanilla note.',
  },
  {
    name: 'White Blossom',
    base: 'White cake',
    description: 'A delicate, snow-white crumb with a clean, light vanilla flavour.',
  },
  {
    name: 'Golden Hour',
    base: 'Yellow butter cake',
    description:
      'A golden, buttery cake with a tender crumb. A lower-sugar version is available on request.',
  },
  {
    name: 'Midnight Fudge',
    base: 'Chocolate fudge',
    description: 'Deep, rich chocolate fudge cake for true chocolate lovers.',
  },
  {
    name: 'Velvet Rose',
    base: 'Red velvet',
    description: 'Velvety red cake with a gentle cocoa note.',
  },
  {
    name: 'Confetti Garden',
    base: 'Rainbow bits',
    description: 'Light vanilla cake flecked with rainbow bits.',
  },
];
