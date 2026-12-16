import { describe, expect, it } from 'vitest'
import { getPublishedPosts, getPublishedTopics } from '../helpers/content'
import { DIST_DIR, findJsonLdNode, readDist, readRoute, visibleText } from '../helpers/dist'
import { compileRoutes, loadVercelConfig, resolveRequest } from '../../scripts/vercel-routing.ts'
import {
  PRODUCT,
  PRODUCT_EDITION_LABEL,
  PRODUCT_ETSY_LISTING_URL,
  PRODUCT_FAQS,
  PRODUCT_ROUTE,
  PRODUCT_SELLER_NOTE,
  getProductRecord,
} from '../../src/lib/product'
import { INDEPENDENCE_NOTICE, SITE_ORIGIN } from '../../src/lib/site'

const routes = compileRoutes(loadVercelConfig(process.cwd()))

function markdownLinks(markdown: string): string[] {
  return [...markdown.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((match) => match[1])
}

function plainBody(markdown: string): string {
  return markdown.trim().replace(/\s+/g, ' ')
}

describe('agent-readable surfaces', () => {
  it('publishes llms.txt with working links to every key page', () => {
    const llms = readDist('llms.txt')
    expect(llms.startsWith('# Decoding Disney\n\n> ')).toBe(true)
    expect(llms).toContain(`${SITE_ORIGIN}${PRODUCT_ROUTE}`)
    expect(llms).toContain(`${SITE_ORIGIN}/about/`)
    expect(llms).toContain(`${SITE_ORIGIN}/llms-full.txt`)
    expect(llms).toContain('available as a $15 digital download on Etsy')
    expect(llms).toContain(PRODUCT_ETSY_LISTING_URL)
    expect(llms).not.toMatch(/coming-soon|not released/)
    expect(llms).not.toMatch(/waitlist|launch list|join the list/i)
    expect(llms).not.toMatch(/guarantee|training data|aggregateRating/i)
    expect(llms).toContain(`${SITE_ORIGIN}/sitemap-index.xml`)
    expect(llms).toContain(`${SITE_ORIGIN}/feed.xml`)
    for (const post of getPublishedPosts()) {
      expect(llms).toContain(`${SITE_ORIGIN}/posts/${post.slug}/`)
      expect(llms).toContain(`${SITE_ORIGIN}/posts/${post.slug}.md`)
    }
    for (const topic of getPublishedTopics()) {
      expect(llms).toContain(`${SITE_ORIGIN}/topics/${topic.id}/`)
    }
    // Lines stay single-line so agents can parse the list.
    expect(llms).not.toMatch(/\n\n\n/)

    for (const url of markdownLinks(llms).filter((link) => link.startsWith(SITE_ORIGIN))) {
      const pathname = new URL(url).pathname
      expect(resolveRequest(routes, DIST_DIR, pathname).status, url).toBe(200)
    }
  })

  it('publishes a Markdown twin of every post with the author’s words intact', () => {
    for (const post of getPublishedPosts()) {
      const markdown = readDist(`posts/${post.slug}.md`)
      expect(markdown.startsWith(`# ${post.data.title}\n`)).toBe(true)
      expect(markdown).toContain(`- Canonical: ${SITE_ORIGIN}/posts/${post.slug}/`)
      expect(markdown).toContain(`- Author: [Tytus](${SITE_ORIGIN}/about/)`)
      expect(plainBody(markdown)).toContain(plainBody(post.body))
      if (Array.isArray(post.data.takeaways)) {
        expect(markdown).toContain('## Key takeaways')
        for (const item of post.data.takeaways as string[]) expect(markdown).toContain(`- ${item}`)
      }
      expect(markdown).toContain(INDEPENDENCE_NOTICE)
      expect(markdown).not.toMatch(/<[a-z][^>]*>/i)
    }
  })

  it('publishes llms-full.txt with every post and the product facts under one title', () => {
    const full = readDist('llms-full.txt')
    expect(full.match(/^# /gm) ?? []).toHaveLength(1)
    expect(full).toContain(`## ${PRODUCT.name}`)
    for (const post of getPublishedPosts()) {
      expect(full).toContain(`## ${post.data.title}`)
      expect(plainBody(full)).toContain(plainBody(post.body.replace(/^(#{1,5}) /gm, '$1# ')))
    }
  })

  it('states the same product facts on every surface', () => {
    const record = getProductRecord()
    const json = JSON.parse(readDist('park-day-playbook.json')) as typeof record
    const markdown = readDist('park-day-playbook.md')
    const llms = readDist('llms.txt')
    const pageText = visibleText(readRoute(PRODUCT_ROUTE))
    const offer = findJsonLdNode(readRoute(PRODUCT_ROUTE), 'Product')?.offers as Record<
      string,
      unknown
    >

    expect(json).toEqual(record)

    const facts = [
      PRODUCT.name,
      '$15',
      PRODUCT.format,
      PRODUCT.deliveryMethod!,
      PRODUCT_EDITION_LABEL,
      PRODUCT_SELLER_NOTE,
      PRODUCT.limits,
    ]
    for (const fact of facts) {
      expect(markdown, fact).toContain(fact)
      expect(pageText, fact).toContain(fact)
    }
    for (const fact of [PRODUCT.name, '$15', PRODUCT.format, PRODUCT_EDITION_LABEL]) {
      expect(llms, fact).toContain(fact)
    }
    for (const faq of PRODUCT_FAQS) {
      expect(markdown).toContain(faq.question)
      expect(markdown).toContain(faq.answer)
    }

    expect(json.buyUrl).toBe(PRODUCT_ETSY_LISTING_URL)
    expect(offer.url).toBe(json.buyUrl)
    expect(offer.price).toBe(json.price?.amount)
    expect(offer.priceCurrency).toBe(json.price?.currency)
    expect(markdown).toContain(`(${PRODUCT_ETSY_LISTING_URL})`)
  })

  it('points each article and the product page at its Markdown twin', () => {
    expect(readRoute(PRODUCT_ROUTE)).toContain(
      '<link rel="alternate" type="text/markdown" href="/park-day-playbook.md"'
    )
    for (const post of getPublishedPosts()) {
      expect(readRoute(`/posts/${post.slug}/`)).toContain(
        `<link rel="alternate" type="text/markdown" href="/posts/${post.slug}.md"`
      )
    }
  })
})
