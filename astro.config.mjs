import { defineConfig } from 'astro/config';
import home from './src/data/home.json' with { type: 'json' };

// Static output: deploys as-is to Vercel or Netlify (build command `npm run build`, output `dist/`).
export default defineConfig({
  site: home.site.url,
  output: 'static',
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
});
