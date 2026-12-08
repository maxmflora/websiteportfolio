import { defineConfig } from 'astro/config';
import home from './src/data/home.json' with { type: 'json' };

// Static output (`npm run build` → `dist/`).
// SITE_URL and BASE_PATH are set by the GitHub Pages workflow (.github/workflows/deploy.yml), where the
// site is served from https://<user>.github.io/<repo>/. Locally and on a custom domain they're unset,
// so the site uses home.site.url and is served from "/".
export default defineConfig({
  site: process.env.SITE_URL || home.site.url,
  base: process.env.BASE_PATH || '/',
  output: 'static',
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
});
