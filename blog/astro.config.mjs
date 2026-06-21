import { defineConfig } from 'astro/config';

// Static output — deploy the `dist/` folder to any static host (a CDN, GitHub
// Pages, S3, …). This site has zero coupling to the apps or the backend.
export default defineConfig({
  site: 'https://example.com',
  output: 'static',
});
