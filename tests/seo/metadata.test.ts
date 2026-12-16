import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { getPublishedPosts, getPublishedTopics } from '../helpers/content'
import {
  extractJsonLdNodes,
  fileRoute,
  findCanonicalHref,
  findJsonLdNode,
  findMetaContent,
  getTitle,
  listHtmlFiles,
  readDist,
  readRoute,
  visibleText,
} from '../helpers/dist'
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

const ASTRO_CONFIG_PATH = path.resolve(process.cwd(), 'astro.config.mjs')
const AUTHOR_URL = `${SITE_ORIGIN}${ABOUT_ROUTE}`

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function indexablePages(): { route: string; html: string }[] {
  return listHtmlFiles()
    .map((file) => ({ route: fileRoute(file), html: readFileSync(file, 'utf8') }))
    .filter(({ html }) => findMetaContent(html, 'name', 'robots') === 'index, follow')
}

describe('seo metadata regression checks', () => {
  it('gives every indexable page a unique title, description and self-referencing canonical', () => {
    const pages = indexablePages()
    expect(pages.length).toBeGreaterThan(8)
    const titles = new Set<string>()
    const descriptions = new Set<string>()

    for (const { route, html } of pages) {
      const title = getTitle(html)
      const description = findMetaContent(html, 'name', 'description')
      expect(title, route).toBeTruthy()
      expect(description, route).toBeTruthy()
      expect(description!.length, route).toBeGreaterThan(40)
      expect(titles.has(title!), `duplicate title on ${route}`).toBe(false)
      expect(descriptions.has(description!), `duplicate description on ${route}`).toBe(false)
      titles.add(title!)
      descriptions.add(description!)

      expect(findCanonicalHref(html), route).toBe(`${SITE_ORIGIN}${route}`)
      expect(findMetaContent(html, 'property', 'og:url'), route).toBe(`${SITE_ORIGIN}${route}`)
      expect(findMetaContent(html, 'property', 'og:title'), route).toBe(title)
      expect(findMetaContent(html, 'property', 'og:image'), route).toMatch(
        new RegExp(`^${escapeRegExp(SITE_ORIGIN)}/`)
      )
      expect(findMetaContent(html, 'name', 'twitter:card'), route).toBe('summary_large_image')
      expect(html, route).toMatch(/<html lang="en">/)
    }
  })

  it('parses every JSON-LD block on every page', () => {
    for (const file of listHtmlFiles()) {
      const html = readFileSync(file, 'utf8')
      expect(() => extractJsonLdNodes(html), file).not.toThrow()
      for (const node of extractJsonLdNodes(html)) {
        expect(typeof node['@type'], file).toBe('string')
      }
    }
  })

  it('renders site identity on the home page', () => {
    const homeHtml = readRoute('/')
    expect(findCanonicalHref(homeHtml)).toBe(`${SITE_ORIGIN}/`)
    expect(findMetaContent(homeHtml, 'property', 'og:image')).toBe(
      new URL(DEFAULT_OG_IMAGE_PATH, SITE_ORIGIN).toString()
    )
    expect(findMetaContent(homeHtml, 'property', 'og:image:width')).toBe(
      String(DEFAULT_OG_IMAGE_WIDTH)
    )
    expect(findMetaContent(homeHtml, 'property', 'og:image:height')).toBe(
      String(DEFAULT_OG_IMAGE_HEIGHT)
    )
    expect(findMetaContent(homeHtml, 'property', 'og:image:alt')).toBe(DEFAULT_OG_IMAGE_ALT)
    expect(findMetaContent(homeHtml, 'name', 'twitter:image:alt')).toBe(DEFAULT_OG_IMAGE_ALT)
    expect(findMetaContent(homeHtml, 'name', 'twitter:image')).toBe(
      findMetaContent(homeHtml, 'property', 'og:image')
    )

    const website = findJsonLdNode(homeHtml, 'WebSite')
    const author = findJsonLdNode(homeHtml, 'Person')
    expect(website?.name).toBe(SITE_NAME)
    expect(website?.url).toBe(`${SITE_ORIGIN}/`)
    expect(author?.name).toBe(AUTHOR_NAME)
    expect(author?.url).toBe(AUTHOR_URL)
  })

  it('renders BlogPosting and BreadcrumbList data that match each post page', () => {
    for (const post of getPublishedPosts()) {
      const route = `/posts/${post.slug}/`
      const html = readRoute(route)
      const canonical = findCanonicalHref(html)
      const ogImage = findMetaContent(html, 'property', 'og:image')
      const excerpt = (post.data.excerpt as string).trim().replace(/\s+/g, ' ')

      expect(canonical).toBe(`${SITE_ORIGIN}${route}`)
      expect(findMetaContent(html, 'name', 'description')).toBe(excerpt)
      expect(findMetaContent(html, 'property', 'og:type')).toBe('article')
      const ogImageData = post.data.ogImage as { width?: number; height?: number } | undefined
      if (ogImageData) {
        expect(findMetaContent(html, 'property', 'og:image:width')).toBe(
          String(ogImageData.width ?? DEFAULT_OG_IMAGE_WIDTH)
        )
        expect(findMetaContent(html, 'property', 'og:image:height')).toBe(
          String(ogImageData.height ?? DEFAULT_OG_IMAGE_HEIGHT)
        )
      } else if (post.coverImagePath) {
        expect(Number(findMetaContent(html, 'property', 'og:image:width'))).toBeGreaterThan(0)
        expect(Number(findMetaContent(html, 'property', 'og:image:height'))).toBeGreaterThan(0)
        expect(findMetaContent(html, 'property', 'og:image:alt')).toBe(post.data.coverImageAlt)
      } else {
        expect(ogImage).toBe(new URL(DEFAULT_OG_IMAGE_PATH, SITE_ORIGIN).toString())
        expect(findMetaContent(html, 'property', 'og:image:width')).toBe(
          String(DEFAULT_OG_IMAGE_WIDTH)
        )
        expect(findMetaContent(html, 'property', 'og:image:height')).toBe(
          String(DEFAULT_OG_IMAGE_HEIGHT)
        )
        expect(findMetaContent(html, 'property', 'og:image:alt')).toBe(DEFAULT_OG_IMAGE_ALT)
      }
      expect(findMetaContent(html, 'property', 'article:author')).toBe(
        (post.data.author as { name: string }).name
      )
      const published = new Date(post.data.date as string).toISOString()
      expect(findMetaContent(html, 'property', 'article:published_time')).toBe(published)

      if (Array.isArray(post.data.keywords) && post.data.keywords.length > 0) {
        expect(findMetaContent(html, 'name', 'keywords')).toBe(post.data.keywords.join(', '))
      } else {
        expect(findMetaContent(html, 'name', 'keywords')).toBeUndefined()
      }

      const article = findJsonLdNode(html, 'BlogPosting')
      expect(article?.headline).toBe(post.data.title)
      expect(article?.description).toBe(excerpt)
      expect(article?.image).toBe(ogImage)
      expect(article?.mainEntityOfPage).toBe(canonical)
      expect(article?.datePublished).toBe(published)
      expect(article?.dateModified).toBe(
        new Date((post.data.updatedDate ?? post.data.date) as string).toISOString()
      )
      expect(article?.author).toEqual({
        '@type': 'Person',
        '@id': `${AUTHOR_URL}#author`,
        name: AUTHOR_NAME,
        url: AUTHOR_URL,
      })

      // The visible trail lists the same ancestors as the structured trail.
      const breadcrumb = findJsonLdNode(html, 'BreadcrumbList')
      const items = breadcrumb?.itemListElement as { name: string; item: string }[]
      expect(items.map((item) => item.item)).toEqual([
        `${SITE_ORIGIN}/`,
        `${SITE_ORIGIN}/topics/${post.data.topic}/`,
        canonical,
      ])
      const nav = html.match(/<nav class="breadcrumbs"[\s\S]*?<\/nav>/)?.[0] ?? ''
      expect(visibleText(nav)).toBe(items.map((item) => item.name).join(' '))
    }
  })

  it('renders CollectionPage data on hubs and the articles index', () => {
    for (const topic of getPublishedTopics()) {
      const html = readRoute(`/topics/${topic.id}/`)
      const page = findJsonLdNode(html, 'CollectionPage')
      expect(page?.name).toBe(topic.data.title)
      const list = (page?.mainEntity as { itemListElement: { url: string }[] }).itemListElement
      const expected = getPublishedPosts().filter((post) => post.data.topic === topic.id)
      expect(list).toHaveLength(expected.length)
      expect(findJsonLdNode(html, 'BreadcrumbList')).toBeDefined()
    }
    const articles = findJsonLdNode(readRoute('/articles/'), 'CollectionPage')
    const list = (articles?.mainEntity as { itemListElement: unknown[] }).itemListElement
    expect(list).toHaveLength(getPublishedPosts().length)
  })

  it('renders canonical author identity on the About page', () => {
    const html = readRoute(ABOUT_ROUTE)
    const aboutPage = findJsonLdNode(html, 'AboutPage')
    const author = findJsonLdNode(html, 'Person')

    expect(findCanonicalHref(html)).toBe(AUTHOR_URL)
    expect(aboutPage?.mainEntity).toBe(`${AUTHOR_URL}#author`)
    expect(author?.name).toBe(AUTHOR_NAME)
    expect(author?.url).toBe(AUTHOR_URL)
  })

  it('keeps robots and web manifest SEO assets valid', () => {
    const robots = readDist('robots.txt')
    const manifest = JSON.parse(readDist('favicon/site.webmanifest')) as {
      name: string
      short_name: string
      icons: Array<{ src: string }>
    }

    expect(robots).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap-index.xml`)
    expect(robots).not.toMatch(/^Disallow:\s*\S/m)
    expect(robots).toMatch(/User-agent: \*\nAllow: \//)
    for (const crawler of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot']) {
      expect(robots).toContain(`User-agent: ${crawler}`)
    }
    expect(manifest.name).toBe(SITE_NAME)
    expect(manifest.short_name).toBe('DecodingDisney')
    expect(manifest.icons.every((icon) => icon.src.startsWith('/favicon/'))).toBe(true)
  })

  it('renders complete product metadata and evidence-based structured data', () => {
    const html = readRoute(PRODUCT_ROUTE)
    const product = findJsonLdNode(html, 'Product')
    const faq = findJsonLdNode(html, 'FAQPage')

    expect(findCanonicalHref(html)).toBe(`${SITE_ORIGIN}${PRODUCT_ROUTE}`)
    expect(getTitle(html)).toBe(PRODUCT_META_TITLE)
    expect(findMetaContent(html, 'name', 'description')).toBe(PRODUCT_DESCRIPTION)
    expect(findMetaContent(html, 'property', 'og:title')).toBe(PRODUCT_META_TITLE)
    expect(findMetaContent(html, 'property', 'og:description')).toBe(PRODUCT_DESCRIPTION)
    expect(findMetaContent(html, 'name', 'twitter:image:alt')).toBe(PRODUCT_SOCIAL_IMAGE.alt)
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

    expect(PRODUCT.offer.state).toBe('available')
    for (const key of ['deliveryMethod', 'refundPolicy', 'updatePolicy']) {
      expect(product).not.toHaveProperty(key)
    }
    expect(product?.name).toBe(PRODUCT.name)
    expect(product?.description).toBe(PRODUCT_DESCRIPTION)
    expect(product?.brand).toEqual({ '@type': 'Brand', name: 'Decoding the Parks' })
    expect(product?.offers).toEqual({
      '@type': 'Offer',
      url: PRODUCT_ETSY_LISTING_URL,
      price: 15,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      seller: { '@type': 'Organization', name: 'DecodingTheParks' },
    })
    const images = product?.image as string[]
    expect(images[0]).toBe(new URL(PRODUCT_SOCIAL_IMAGE.path, SITE_ORIGIN).toString())
    expect(images.length).toBeGreaterThanOrEqual(2)
    // The visible purchase link and price match the structured Offer.
    expect(html).toContain(`href="${PRODUCT_ETSY_LISTING_URL}"`)
    expect(html).toContain('Buy on Etsy — $15')
    // No reviews, ratings or shipping claims until real ones exist and are shown on the page.
    for (const key of ['review', 'aggregateRating', 'priceValidUntil', 'shippingDetails']) {
      expect(JSON.stringify(product)).not.toContain(`"${key}"`)
      expect(JSON.stringify(product?.offers)).not.toContain(`"${key}"`)
    }
    expect(findJsonLdNode(html, 'BreadcrumbList')).toBeUndefined()

    const questions = faq?.mainEntity as { name: string; acceptedAnswer: { text: string } }[]
    expect(questions).toHaveLength(PRODUCT_FAQS.length)
    for (const item of PRODUCT_FAQS) {
      expect(questions).toContainEqual({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })
      expect(visibleText(html)).toContain(item.question)
      expect(visibleText(html)).toContain(item.answer)
    }
  })

  it('uses FAQPage only where the questions are shown', () => {
    for (const file of listHtmlFiles()) {
      const html = readFileSync(file, 'utf8')
      if (fileRoute(file) === PRODUCT_ROUTE) continue
      expect(findJsonLdNode(html, 'FAQPage'), file).toBeUndefined()
    }
  })

  it('keeps Astro site origin aligned with shared site metadata constants', () => {
    const astroConfig = readFileSync(ASTRO_CONFIG_PATH, 'utf8')
    const sitePattern = new RegExp(`site:\\s*['"]${escapeRegExp(SITE_ORIGIN)}['"]`)
    expect(astroConfig).toMatch(sitePattern)
  })
})
