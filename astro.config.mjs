import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Local builds preview the custom domain. Releases use the host configured in Pages.
const host = process.env.PAGES_HOST || 'kyle.seneker.io';
if (!['kyle.seneker.io', 'kyleseneker.github.io'].includes(host)) {
  throw new Error(`Unexpected GitHub Pages host: ${host}`);
}

export default defineConfig({
  site: `https://${host}`,
  integrations: [sitemap({ filter: (page) => !page.endsWith('/og/') })],
  build: { inlineStylesheets: 'always' },
});
