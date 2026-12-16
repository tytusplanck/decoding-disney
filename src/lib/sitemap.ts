import { getIndexablePages } from './pages'
import { absoluteUrl, toIsoDate } from './site'

export const SITEMAP_PAGES_ROUTE = '/sitemap-0.xml'

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export async function buildSitemapXml(): Promise<string> {
  const pages = await getIndexablePages()
  const urls = pages.map((page) => {
    const lastmod = page.lastmod ? `<lastmod>${toIsoDate(page.lastmod)}</lastmod>` : ''
    return `<url><loc>${escapeXml(absoluteUrl(page.path))}</loc>${lastmod}</url>`
  })
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

export async function buildSitemapIndexXml(): Promise<string> {
  const pages = await getIndexablePages()
  const latest = pages
    .map((page) => page.lastmod)
    .filter((date): date is Date => date instanceof Date)
    .sort((a, b) => b.getTime() - a.getTime())
    .at(0)
  const lastmod = latest ? `<lastmod>${toIsoDate(latest)}</lastmod>` : ''
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `<sitemap><loc>${absoluteUrl(SITEMAP_PAGES_ROUTE)}</loc>${lastmod}</sitemap>`,
    '</sitemapindex>',
    '',
  ].join('\n')
}
