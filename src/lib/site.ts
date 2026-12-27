export const site = {
  name: 'Eco-Structure Design',
  tagline: 'Eco-friendly, economic and safe design of structures using AI and optimization',
  contactName: 'Dr. Galib Muktadir',
  email: 'galib.muktadir.ratul@gmail.com',
  promoVideo: 'cKlXEyEv9vM',
  /** The final address. Any other host is a preview and is kept out of search engines. */
  liveHost: 'www.ecostructuredesign.com',
};

export const nav = [
  { href: '/about', label: 'About' },
  { href: '/ongoing-work', label: 'Research' },
  { href: '/open-topics', label: 'Open topics' },
  { href: '/people', label: 'People' },
  { href: '/talks', label: 'Talks' },
  { href: '/contact', label: 'Contact' },
];

/** Prefix an internal path with the configured base path. */
export const url = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path;

export const mailto = (subject: string) => `mailto:${site.email}?subject=${encodeURIComponent(subject)}`;
