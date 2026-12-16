import { readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { defineConfig } from 'astro/config'
import { buildCloudflareRedirects } from './src/lib/redirects.ts'

/** Every built page's path, from the index.html files in the output directory. */
function builtPagePaths(outDir) {
  return readdirSync(outDir, { recursive: true })
    .map((file) => String(file).split(path.sep).join('/'))
    .filter((file) => file === 'index.html' || file.endsWith('/index.html'))
    .map((file) => `/${file.slice(0, -'index.html'.length)}`)
}

/** Writes dist/_redirects for Cloudflare after each build. */
const cloudflareRedirects = {
  name: 'cloudflare-redirects',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const outDir = fileURLToPath(dir)
      writeFileSync(
        path.join(outDir, '_redirects'),
        buildCloudflareRedirects(builtPagePaths(outDir))
      )
    },
  },
}

export default defineConfig({
  // Keep this aligned with SITE_ORIGIN in src/lib/site.ts (validated in tests/seo/metadata.test.ts).
  site: 'https://decodingdisney.com',
  // Astro 7 defaults to JSX-style whitespace removal, which glues inline elements together
  // ("Tytus·Published"). Keep HTML-aware compression so text renders exactly as written.
  compressHTML: true,
  // The whole stylesheet is about 3 kB compressed. Inlining it removes the one render-blocking
  // request on a reader's first page view, which matters most on a phone in the park.
  build: { inlineStylesheets: 'always' },
  integrations: [cloudflareRedirects],
  // The sitemap, robots.txt, llms.txt and Markdown twins are generated in src/pages from src/lib.
})
