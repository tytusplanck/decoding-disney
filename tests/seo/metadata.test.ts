import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { getPublishedPosts } from '../helpers/content'
import {
  ABOUT_ROUTE,
  AUTHOR_NAME,
  DEFAULT_OG_IMAGE_ALT,
  DEFAULT_OG_IMAGE_HEIGHT,
  DEFAULT_OG_IMAGE_PATH,
  DEFAULT_OG_IMAGE_WIDTH,
  SITE_NAME,
  SITE_ORIGIN,
} from '../../src/lib/site'
import {
  PRODUCT,
  PRODUCT_DESCRIPTION,
  PRODUCT_ETSY_LISTING_URL,
  PRODUCT_FAQS,
  PRODUCT_META_TITLE,
  PRODUCT_ROUTE,
  PRODUCT_SOCIAL_IMAGE,
} from '../../src/lib/product'

const DIST_DIR = path.resolve(process.cwd(), 'dist')
const ASTRO_CONFIG_PATH = path.resolve(process.cwd(), 'astro.config.mjs')

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function parseAttributes(tag: string): Map<string, string> {
  const attributes = new Map<string, string>()
  const attrPattern = /([a-zA-Z:-]+)=(["'])([\s\S]*?)\2/g
  let match: RegExpExecArray | null

  while ((match = attrPattern.exec(tag)) !== null) {
    attributes.set(match[1], match[3])
  }

  return attributes
}

function findMetaContent(
  html: string,
  key: 'name' | 'property',
  value: string
): string | undefined {
  const tagPattern = /<meta\b[^>]*>/gi
  let tagMatch: RegExpExecArray | null

  while ((tagMatch = tagPattern.exec(html)) !== null) {
    const attrs = parseAttributes(tagMatch[0])
    if (attrs.get(key) === value) {
      return attrs.get('content')
    }
  }

  return undefined
}

function findCanonicalHref(html: string): string | undefined {
  const linkPattern = /<link\b[^>]*>/gi
  let tagMatch: RegExpExecArray | null

  while ((tagMatch = linkPattern.exec(html)) !== null) {
    const attrs = parseAttributes(tagMatch[0])
    if (attrs.get('rel') === 'canonical') {
      return attrs.get('href')
    }
  }

  return undefined
}

function extractArticleJsonLd(html: string): Record<string, unknown> | undefined {
  const scriptPattern = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let scriptMatch: RegExpExecArray | null

  while ((scriptMatch = scriptPattern.exec(html)) !== null) {
    const text = scriptMatch[1].trim()
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>
      if (parsed['@type'] === 'Article') {
        return parsed
      }
    } catch {
      // Ignore malformed script blocks and continue scanning.
    }
  }

  return undefined
}

function extractJsonLd(html: string): Record<string, unknown>[] {
  const values: Record<string, unknown>[] = []
  const scriptPattern = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let scriptMatch: RegExpExecArray | null

  while ((scriptMatch = scriptPattern.exec(html)) !== null) {
    try {
      values.push(JSON.parse(scriptMatch[1].trim()) as Record<string, unknown>)
    } catch {
      // Malformed JSON-LD is asserted by the expected graph checks below.
    }
  }

  return values
}

describe('seo metadata regression checks', () => {
  it('renders canonical and social metadata on home page', () => {
    const homeHtml = readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8')
    const canonical = findCanonicalHref(homeHtml)
    const ogUrl = findMetaContent(homeHtml, 'property', 'og:url')
    const ogImage = findMetaContent(homeHtml, 'property', 'og:image')
    const ogImageWidth = findMetaContent(homeHtml, 'property', 'og:image:width')
    const ogImageHeight = findMetaContent(homeHtml, 'property', 'og:image:height')
    const ogImageAlt = findMetaContent(homeHtml, 'property', 'og:image:alt')
    const twitterImage = findMetaContent(homeHtml, 'name', 'twitter:image')
    const twitterImageAlt = findMetaContent(homeHtml, 'name', 'twitter:image:alt')

    expect(canonical).toBe(`${SITE_ORIGIN}/`)
    expect(ogUrl).toBe(canonical)
    expect(ogImage).toBe(new URL(DEFAULT_OG_IMAGE_PATH, SITE_ORIGIN).toString())
    expect(ogImageWidth).toBe(String(DEFAULT_OG_IMAGE_WIDTH))
    expect(ogImageHeight).toBe(String(DEFAULT_OG_IMAGE_HEIGHT))
    expect(ogImageAlt).toBe(DEFAULT_OG_IMAGE_ALT)
    expect(twitterImage).toBe(ogImage)
    expect(twitterImageAlt).toBe(DEFAULT_OG_IMAGE_ALT)

    const graph = extractJsonLd(homeHtml)
      .flatMap((entry) => (Array.isArray(entry['@graph']) ? entry['@graph'] : [entry]))
      .filter(
        (entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null
      )
    const website = graph.find((entry) => entry['@type'] === 'WebSite')
    const author = graph.find((entry) => entry['@type'] === 'Person')

    expect(website?.name).toBe(SITE_NAME)
    expect(website?.url).toBe(`${SITE_ORIGIN}/`)
    expect(author?.name).toBe(AUTHOR_NAME)
    expect(author?.url).toBe(`${SITE_ORIGIN}${ABOUT_ROUTE}`)
  })

  it('renders canonical, article, and structured metadata on post pages', () => {
    for (const post of getPublishedPosts()) {
      const postHtml = readFileSync(path.join(DIST_DIR, 'posts', post.slug, 'index.html'), 'utf8')
      const canonical = findCanonicalHref(postHtml)
      const description = findMetaContent(postHtml, 'name', 'description')
      const ogUrl = findMetaContent(postHtml, 'property', 'og:url')
      const ogImage = findMetaContent(postHtml, 'property', 'og:image')
      const ogImageWidth = findMetaContent(postHtml, 'property', 'og:image:width')
      const ogImageHeight = findMetaContent(postHtml, 'property', 'og:image:height')
      const ogImageAlt = findMetaContent(postHtml, 'property', 'og:image:alt')
      const articleAuthor = findMetaContent(postHtml, 'property', 'article:author')
      const keywordsMeta = findMetaContent(postHtml, 'name', 'keywords')
      const jsonLd = extractArticleJsonLd(postHtml)

      expect(canonical?.includes(`/posts/${post.slug}`)).toBe(true)
      expect(ogUrl).toBe(canonical)
      expect(description).toBe(post.data.excerpt)
      expect(ogImage?.startsWith(`${SITE_ORIGIN}/`)).toBe(true)

      const ogImageData = post.data.ogImage as
        | { width?: number; height?: number; url?: string }
        | undefined
      if (ogImageData?.url) {
        expect(ogImageWidth).toBe(String(ogImageData.width ?? DEFAULT_OG_IMAGE_WIDTH))
        expect(ogImageHeight).toBe(String(ogImageData.height ?? DEFAULT_OG_IMAGE_HEIGHT))
      } else if (
        typeof post.data.coverImage === 'string' &&
        post.data.coverImage.trim().length > 0
      ) {
        expect(Number(ogImageWidth)).toBeGreaterThan(0)
        expect(Number(ogImageHeight)).toBeGreaterThan(0)
        expect(ogImageAlt).toBe(post.data.coverImageAlt)
      } else {
        expect(ogImage).toBe(new URL(DEFAULT_OG_IMAGE_PATH, SITE_ORIGIN).toString())
        expect(ogImageWidth).toBe(String(DEFAULT_OG_IMAGE_WIDTH))
        expect(ogImageHeight).toBe(String(DEFAULT_OG_IMAGE_HEIGHT))
        expect(ogImageAlt).toBe(DEFAULT_OG_IMAGE_ALT)
      }

      expect(articleAuthor).toBe((post.data.author as { name: string }).name)

      if (Array.isArray(post.data.keywords) && post.data.keywords.length > 0) {
        expect(keywordsMeta).toBe(post.data.keywords.join(', '))
      } else {
        expect(keywordsMeta).toBeUndefined()
      }

      expect(jsonLd?.headline).toBe(post.data.title)
      expect(jsonLd?.description).toBe(post.data.excerpt)
      expect(jsonLd?.image).toBe(ogImage)
      expect(String(jsonLd?.mainEntityOfPage).includes(`/posts/${post.slug}`)).toBe(true)
      expect(jsonLd?.author).toEqual({
        '@type': 'Person',
        name: AUTHOR_NAME,
        url: `${SITE_ORIGIN}${ABOUT_ROUTE}`,
      })
    }
  })

  it('renders canonical author identity on the About page', () => {
    const html = readFileSync(path.join(DIST_DIR, 'about', 'index.html'), 'utf8')
    const canonical = findCanonicalHref(html)
    const graph = extractJsonLd(html)
      .flatMap((entry) => (Array.isArray(entry['@graph']) ? entry['@graph'] : [entry]))
      .filter(
        (entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null
      )
    const aboutPage = graph.find((entry) => entry['@type'] === 'AboutPage')
    const author = graph.find((entry) => entry['@type'] === 'Person')

    expect(canonical).toBe(`${SITE_ORIGIN}${ABOUT_ROUTE}`)
    expect(aboutPage?.mainEntity).toBe(`${SITE_ORIGIN}${ABOUT_ROUTE}#author`)
    expect(author?.name).toBe(AUTHOR_NAME)
    expect(author?.url).toBe(canonical)
  })

  it('keeps robots and web manifest SEO assets valid', () => {
    const robots = readFileSync(path.join(DIST_DIR, 'robots.txt'), 'utf8')
    const manifestRaw = readFileSync(path.join(DIST_DIR, 'favicon', 'site.webmanifest'), 'utf8')
    const manifest = JSON.parse(manifestRaw) as {
      name: string
      short_name: string
      icons: Array<{ src: string }>
    }

    expect(robots).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap-index.xml`)
    expect(robots).not.toMatch(/Disallow:\s*\/lightning-lane-priority-planner\/?/i)
    expect(robots).not.toMatch(/User-agent:\s*OAI-SearchBot[\s\S]*?Disallow:\s*\//i)
    expect(manifest.name).toBe(SITE_NAME)
    expect(manifest.short_name).toBe('DecodingDisney')
    expect(manifest.icons.every((icon) => icon.src.startsWith('/favicon/'))).toBe(true)
  })

  it('renders complete product metadata and evidence-based structured data', () => {
    const html = readFileSync(
      path.join(DIST_DIR, PRODUCT_ROUTE.replaceAll('/', ''), 'index.html'),
      'utf8'
    )
    const canonical = findCanonicalHref(html)
    const title = html.match(/<title>(.*?)<\/title>/i)?.[1]
    const jsonLd = extractJsonLd(html)
    const graph = jsonLd
      .flatMap((entry) => (Array.isArray(entry['@graph']) ? entry['@graph'] : [entry]))
      .filter(
        (entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null
      )
    const product = graph.find((entry) => entry['@type'] === 'Product')
    const faq = graph.find((entry) => entry['@type'] === 'FAQPage')
    const breadcrumb = graph.find((entry) => entry['@type'] === 'BreadcrumbList')

    expect(canonical).toBe(`${SITE_ORIGIN}${PRODUCT_ROUTE}`)
    expect(title).toBe(PRODUCT_META_TITLE)
    expect(findMetaContent(html, 'name', 'description')).toBe(PRODUCT_DESCRIPTION)
    expect(findMetaContent(html, 'property', 'og:title')).toBe(PRODUCT_META_TITLE)
    expect(findMetaContent(html, 'property', 'og:description')).toBe(PRODUCT_DESCRIPTION)
    expect(findMetaContent(html, 'property', 'og:image')).toBe(
      new URL(PRODUCT_SOCIAL_IMAGE.path, SITE_ORIGIN).toString()
    )
    expect(findMetaContent(html, 'property', 'og:image:width')).toBe(
      String(PRODUCT_SOCIAL_IMAGE.width)
    )
    expect(findMetaContent(html, 'property', 'og:image:height')).toBe(
      String(PRODUCT_SOCIAL_IMAGE.height)
    )
    expect(findMetaContent(html, 'property', 'og:image:alt')).toBe(PRODUCT_SOCIAL_IMAGE.alt)
    expect(findMetaContent(html, 'name', 'twitter:image:alt')).toBe(PRODUCT_SOCIAL_IMAGE.alt)

    expect(product?.name).toBe(PRODUCT.name)
    expect(product?.description).toBe(PRODUCT_DESCRIPTION)
    expect(PRODUCT.offer.state).toBe('available')
    const offer = product?.offers as Record<string, unknown> | undefined
    expect(offer).toEqual({
      '@type': 'Offer',
      url: PRODUCT_ETSY_LISTING_URL,
      price: 15,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    })
    // The visible purchase link and price match the structured Offer; only Offer.url leaves the site.
    expect(html).toContain(`href="${PRODUCT_ETSY_LISTING_URL}"`)
    expect(html).toContain('Buy on Etsy — $15')
    expect(product).not.toHaveProperty('review')
    expect(product).not.toHaveProperty('aggregateRating')
    expect(product).not.toHaveProperty('deliveryMethod')
    expect(product).not.toHaveProperty('refundPolicy')
    expect(product).not.toHaveProperty('updatePolicy')
    expect(JSON.stringify(product)).not.toMatch(/rating|review|priceValidUntil|shipping/i)
    expect(faq).toBeDefined()
    expect(breadcrumb).toBeUndefined()
    expect(html).not.toContain('aria-label="Breadcrumb"')

    const faqEntities = faq?.mainEntity as Array<{
      name: string
      acceptedAnswer: { text: string }
    }>
    expect(PRODUCT_FAQS).toHaveLength(2)
    expect(faqEntities).toHaveLength(PRODUCT_FAQS.length)
    for (const item of PRODUCT_FAQS) {
      expect(faqEntities).toContainEqual({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })
      expect(html).toContain(item.question)
      expect(html).toContain(item.answer)
    }
  })

  it('keeps Astro site origin aligned with shared site metadata constants', () => {
    const astroConfig = readFileSync(ASTRO_CONFIG_PATH, 'utf8')
    const sitePattern = new RegExp(`site:\\s*['"]${escapeRegExp(SITE_ORIGIN)}['"]`)
    expect(astroConfig).toMatch(sitePattern)
  })
})
