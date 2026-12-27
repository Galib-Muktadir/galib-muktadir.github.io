import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL and BASE_PATH are set by the deploy workflow, so the same code works
// at a github.io address now and at www.ecostructuredesign.com later.
// GitHub reports a new domain as http:// until its certificate is ready, so always link to https.
export default defineConfig({
  site: (process.env.SITE_URL || 'https://www.ecostructuredesign.com').replace(/^http:/, 'https:'),
  base: process.env.BASE_PATH || '/',
  integrations: [sitemap()],
  redirects: { '/home': (process.env.BASE_PATH || '').replace(/\/$/, '') + '/' },
});
