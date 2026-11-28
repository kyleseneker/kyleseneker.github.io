import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://kyle.seneker.io',
  integrations: [sitemap()],
  build: { inlineStylesheets: 'always' },
});
