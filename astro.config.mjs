import { defineConfig } from 'astro/config'

export default defineConfig({
  // Keep this aligned with SITE_ORIGIN in src/lib/site.ts (validated in tests/seo/metadata.test.ts).
  site: 'https://decodingdisney.com',
  // Astro 7 defaults to JSX-style whitespace removal, which glues inline elements together
  // ("Tytus·Published"). Keep HTML-aware compression so text renders exactly as written.
  compressHTML: true,
  // The whole stylesheet is about 3 kB compressed. Inlining it removes the one render-blocking
  // request on a reader's first page view, which matters most on a phone in the park.
  build: { inlineStylesheets: 'always' },
  // The sitemap, robots.txt, llms.txt and Markdown twins are generated in src/pages from src/lib.
})
