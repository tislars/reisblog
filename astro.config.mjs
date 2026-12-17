// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://tislars.github.io',
  trailingSlash: 'ignore',
  // Concept previews (pages/concept/) stay out of the sitemap.
  integrations: [sitemap({ filter: (page) => !page.includes('/concept/') })],
});
