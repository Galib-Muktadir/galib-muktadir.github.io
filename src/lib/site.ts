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
  { href: '/tutorials', label: 'Tutorials' },
  { href: '/talks', label: 'Talks' },
  { href: '/contact', label: 'Contact' },
];

/** The two kinds of recorded sessions. Each entry in src/data/talks.json belongs to one. */
export const areas = {
  tutorials: { title: 'Tutorials', all: 'All tutorials', lead: 'Free video lessons from the group: a series on how structures stand, a full course, tool guides and an introduction to research.', description: 'Free video tutorials from Eco-Structure Design: how structures stand, a prestressed concrete course, AI tool guides and research fundamentals.' },
  talks: { title: 'Talks', all: 'All talks', lead: 'Recorded research talks from the group, free to watch.', description: 'Recorded research talks from Eco-Structure Design on life-cycle assessment and microplastics in the built environment.' },
};

/** Prefix an internal path with the configured base path. */
export const url = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path;

export const mailto = (subject: string) => `mailto:${site.email}?subject=${encodeURIComponent(subject)}`;
