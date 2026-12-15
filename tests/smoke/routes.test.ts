import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { getPublishedPosts } from '../helpers/content'
import {
  PRODUCT,
  PRODUCT_ETSY_LISTING_URL,
  PRODUCT_FAQS,
  PRODUCT_FACTS,
} from '../../src/lib/product'

const DIST_DIR = path.resolve(process.cwd(), 'dist')
const PRODUCT_ROUTE_DIR = 'lightning-lane-priority-planner'

function asNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function extractVisibleHeading(html: string, tag: 'h1'): string | undefined {
  const match = html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'i'))
  if (!match) {
    return undefined
  }

  return match[1]
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .trim()
}

describe('rendered route smoke checks', () => {
  it('renders the home page with expected copy', () => {
    const html = readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8')
    expect(html).toContain('Decoding Disney')
    expect(html).toMatch(/<h1[^>]*>Build a Lightning Lane plan you understand\.<\/h1>/)
    expect(html).not.toContain('How I research and update Decoding Disney')
    expect(html).toContain('Latest articles')
    expect(html).toContain('Explore the Park Day Playbook')
    expect(html).not.toMatch(/waitlist|launch list|join the list/i)
    expect(html).not.toMatch(/ultimate guide|insider knowledge|magical experiences/i)
    expect(html.match(/<h1\b/gi) ?? []).toHaveLength(1)
    expect(html.match(/<h2\b/gi) ?? []).toHaveLength(1)
    expect(html.match(/<h3\b/gi) ?? []).toHaveLength(0)

    for (const post of getPublishedPosts()) {
      expect(html).toContain(`href="/posts/${post.slug}/"`)
      const publishedDate = new Date(post.data.date as string)
      expect(html).toContain(`datetime="${publishedDate.toISOString()}"`)
    }
  })

  it('renders each post page with a nonempty article H1 and no empty cover slot', () => {
    for (const post of getPublishedPosts()) {
      const outputPath = path.join(DIST_DIR, 'posts', post.slug, 'index.html')
      expect(existsSync(outputPath)).toBe(true)
      const html = readFileSync(outputPath, 'utf8')
      const heading = extractVisibleHeading(html, 'h1')

      expect(heading).toBe(post.data.title as string)
      expect(heading?.length).toBeGreaterThan(0)
      expect(html).toContain('"@type":"Article"')
      expect(html).toContain('href="/about/"')

      if (asNonEmptyString(post.data.coverImage) && asNonEmptyString(post.data.coverImageAlt)) {
        expect(html).toMatch(/<figure\b[^>]*class="[^"]*\bpost-cover\b/)
        expect(html).toContain(`alt="${post.data.coverImageAlt}"`)
      } else {
        expect(html).not.toMatch(/<figure\b[^>]*class="[^"]*\bpost-cover\b/)
        expect(html).not.toMatch(/\bcover\.(jpg|jpeg|png|webp|gif)\b/i)
      }
    }
  })

  it('renders a concise author and methodology page', () => {
    const html = readFileSync(path.join(DIST_DIR, 'about', 'index.html'), 'utf8')
    const normalizedHtml = html.replace(/\s+/g, ' ')

    expect(html).toContain('<h1')
    expect(html).toContain('About Decoding Disney')
    expect(html).toContain('Tytus')
    expect(html).toContain('First-hand experience')
    expect(html).toContain('official sources')
    expect(html).toContain('independent, unofficial')
    expect(normalizedHtml).toContain('The Playbook is available as a digital download on Etsy.')
    expect(normalizedHtml).not.toMatch(/coming soon|not yet released/i)
    expect(html).not.toMatch(/waitlist|launch list|join the list/i)
  })

  it('renders feed and sitemap files', () => {
    const feed = readFileSync(path.join(DIST_DIR, 'feed.xml'), 'utf8')
    const sitemap = readFileSync(path.join(DIST_DIR, 'sitemap-index.xml'), 'utf8')
    expect(feed).toContain('<rss')
    expect(sitemap).toContain('<sitemapindex')
  })

  it('renders the 404 page on the shared page shell with a route home', () => {
    const html = readFileSync(path.join(DIST_DIR, '404.html'), 'utf8')
    expect(html).toContain('Page not found')
    expect(html).toContain('page-shell')
    const mainContent = html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? ''
    expect(mainContent).toMatch(/<a\b[^>]*href="\/"/)
  })

  it('renders the simplified product page with core positioning and one workbook screenshot', () => {
    const html = readFileSync(path.join(DIST_DIR, PRODUCT_ROUTE_DIR, 'index.html'), 'utf8')
    const customerFacingHtml = html
      .replace(/<script\b[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    const mainHtml = customerFacingHtml.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? ''
    const normalizedCustomerFacingHtml = customerFacingHtml.replace(/\s+/g, ' ')
    const productCtaTags =
      customerFacingHtml.match(/<a\b[^>]*class="[^"]*\bproduct-button\b[^"]*"[^>]*>/gi) ?? []
    const productCtaHrefs = [...customerFacingHtml.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/gi)]
      .map((match) => match[1]?.replaceAll('&#38;', '&'))
      .filter((href) => href?.startsWith('mailto:'))

    expect(customerFacingHtml.match(/<h1\b/gi) ?? []).toHaveLength(1)
    expect(customerFacingHtml).toMatch(/<h1[^>]*>Park Day Playbook<\/h1>/)
    expect(normalizedCustomerFacingHtml).toContain(
      'Use Tytus’s strategy to protect scarce selections, choose what to book after your first tap, and adapt when the park day changes.'
    )
    expect(normalizedCustomerFacingHtml).toContain(
      'A Walt Disney World planning spreadsheet covering all four parks and eight entrance-and-rope-drop touring setups.'
    )
    expect(normalizedCustomerFacingHtml).toContain('Buy on Etsy — $15')
    expect(normalizedCustomerFacingHtml).toContain(
      'Sold through the DecodingTheParks shop on Etsy.'
    )
    expect(normalizedCustomerFacingHtml).not.toMatch(/coming soon|release details|before launch/i)
    expect(normalizedCustomerFacingHtml).toContain('See the current park-day layout')
    expect(normalizedCustomerFacingHtml).toContain(
      'Choose a touring setup and optional must-do. The playbook adjusts the advance plan and shows what to target next.'
    )
    expect(normalizedCustomerFacingHtml).toContain('What’s included')
    expect(normalizedCustomerFacingHtml).toContain('Before you buy')
    expect(normalizedCustomerFacingHtml).not.toContain('Before you join the list')
    expect(normalizedCustomerFacingHtml).not.toContain('Join the launch list')
    expect(normalizedCustomerFacingHtml).not.toContain('Get the release details')
    expect(normalizedCustomerFacingHtml).not.toContain('Travel agents')
    expect(normalizedCustomerFacingHtml).toContain('Applications')
    expect(normalizedCustomerFacingHtml).toContain(
      'Tested with the current file in Excel for Mac, Excel for the web, Google Sheets, and Apple Numbers.'
    )
    expect(normalizedCustomerFacingHtml).not.toMatch(/Windows/)
    expect(normalizedCustomerFacingHtml).not.toMatch(/waitlist|launch list|join the list/i)
    for (const fact of Object.values(PRODUCT_FACTS)) {
      expect(normalizedCustomerFacingHtml).toContain(fact)
    }
    expect(customerFacingHtml).not.toContain('product-breadcrumb')
    expect(customerFacingHtml).not.toContain('product-eyebrow')
    expect(customerFacingHtml).not.toContain('product-offer')
    expect(customerFacingHtml.match(/<section\b/gi) ?? []).toHaveLength(4)
    expect(customerFacingHtml.match(/<dl\b/gi) ?? []).toHaveLength(1)
    expect(customerFacingHtml.match(/<dt\b/gi) ?? []).toHaveLength(7)
    expect(customerFacingHtml).not.toContain('product-trust')
    expect(customerFacingHtml).not.toContain('product-decisions')
    expect(customerFacingHtml).not.toContain('product-steps')
    expect(customerFacingHtml).not.toContain('product-final')
    expect(customerFacingHtml).not.toContain('<ol')
    expect(customerFacingHtml).not.toMatch(
      /\$9|v1\.0|three modes|\bRC\b|\bMVP\b|\bDraft\b|Owner Review|A travel agent can book/i
    )

    const imageTags = html.match(/<img\b/gi) ?? []
    expect(imageTags).toHaveLength(1)
    expect(PRODUCT_FAQS).toHaveLength(2)
    expect(customerFacingHtml.match(/product-faq__item/g) ?? []).toHaveLength(2)
    expect(customerFacingHtml.match(/<details\b/gi) ?? []).toHaveLength(0)
    expect(customerFacingHtml.match(/<summary\b/gi) ?? []).toHaveLength(0)
    expect(customerFacingHtml).toContain(PRODUCT.workbookPreview.alt)
    expect(customerFacingHtml).toContain(PRODUCT.workbookPreview.caption)

    // Exactly one purchase action, pointing straight at the verified Etsy listing.
    expect(productCtaTags).toHaveLength(1)
    expect(productCtaTags[0]).toContain(`href="${PRODUCT_ETSY_LISTING_URL}"`)
    expect(productCtaTags[0]).not.toMatch(/target=/)
    expect(mainHtml).not.toMatch(/href="mailto:/i)
    expect(productCtaHrefs.filter((href) => href?.includes('launch list'))).toEqual([])
    expect(customerFacingHtml).not.toMatch(/Join the launch list/i)
    expect(customerFacingHtml.match(/product-text-link/g) ?? []).toHaveLength(1)
    expect(customerFacingHtml).toContain('href="#proof"')
    expect(customerFacingHtml).toContain('<dl class="product-facts"')
    expect(customerFacingHtml).toContain('aria-current="page"')
  })

  it('does not describe the Playbook as a waitlist on public pages', () => {
    const publicHtmlPaths = [
      path.join(DIST_DIR, 'index.html'),
      path.join(DIST_DIR, 'about', 'index.html'),
      path.join(DIST_DIR, PRODUCT_ROUTE_DIR, 'index.html'),
      path.join(DIST_DIR, '404.html'),
      ...getPublishedPosts().map((post) => path.join(DIST_DIR, 'posts', post.slug, 'index.html')),
    ]

    for (const filePath of publicHtmlPaths) {
      const html = readFileSync(filePath, 'utf8').replace(/<script\b[\s\S]*?<\/script>/gi, '')
      expect(html, filePath).not.toMatch(/waitlist|launch list|join the list/i)
    }
  })

  it('links to the product from home and the shared header and footer', () => {
    const homeHtml = readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8')
    const productHtml = readFileSync(path.join(DIST_DIR, PRODUCT_ROUTE_DIR, 'index.html'), 'utf8')
    const productHref = '/lightning-lane-priority-planner/'

    expect(homeHtml).toContain(`href="${productHref}"`)
    expect(
      (productHtml.match(new RegExp(`href="${productHref}"`, 'g')) ?? []).length
    ).toBeGreaterThanOrEqual(2)
    expect(productHtml).toContain('mailto:hello@decodingdisney.com')
  })
})
