import { describe, expect, it } from 'vitest'
import { getPublishedPosts } from '../helpers/content'
import { DIST_DIR, findJsonLdNode, readDist, readRoute, visibleText } from '../helpers/dist'
import { compileRoutes, loadVercelConfig, resolveRequest } from '../../scripts/vercel-routing.ts'
import {
  PRODUCT,
  PRODUCT_EDITION_LABEL,
  PRODUCT_ETSY_LISTING_URL,
  PRODUCT_ROUTE,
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
  it('publishes a short llms.txt: the product, the posts and About, with working links', () => {
    const llms = readDist('llms.txt')
    expect(llms.startsWith('# Decoding Disney\n\n> ')).toBe(true)
    expect(llms).toContain(
      '> A personal blog by Tytus about Walt Disney World, theme parks, and broader Disney topics.'
    )
    expect(llms).toContain(INDEPENDENCE_NOTICE)
    expect(llms).toContain(`## ${PRODUCT.name}`)
    expect(llms).toContain(`${SITE_ORIGIN}${PRODUCT_ROUTE}`)
    expect(llms).toContain(`${SITE_ORIGIN}/park-day-playbook.json`)
    expect(llms).toContain('$15 on Etsy, sold by the DecodingTheParks shop.')
    expect(llms).toContain(PRODUCT_EDITION_LABEL)
    expect(llms).toContain(PRODUCT.limits)
    expect(llms).toContain(`${SITE_ORIGIN}/about/`)
    expect(llms).toContain(`${SITE_ORIGIN}/llms-full.txt`)
    for (const post of getPublishedPosts()) {
      expect(llms).toContain(`${SITE_ORIGIN}/posts/${post.slug}/`)
      expect(llms).toContain(`${SITE_ORIGIN}/posts/${post.slug}.md`)
    }
    expect(llms).not.toMatch(/\/topics\/|\/articles\/|\/start-here\/|\/newsletter\//)
    expect(llms).not.toMatch(/coming-soon|not released|waitlist|launch list|join the list/i)
    expect(llms).not.toMatch(/guarantee|training data|aggregateRating|methodology|trusted/i)
    // Lines stay single-line so agents can parse the list.
    expect(llms).not.toMatch(/\n\n\n/)

    for (const url of markdownLinks(llms).filter((link) => link.startsWith(SITE_ORIGIN))) {
      const pathname = new URL(url).pathname
      expect(resolveRequest(routes, DIST_DIR, pathname).status, url).toBe(200)
    }
  })

  it('publishes a Markdown copy of every post with only the author’s words and dates', () => {
    for (const post of getPublishedPosts()) {
      const markdown = readDist(`posts/${post.slug}.md`)
      expect(markdown.startsWith(`# ${post.data.title}\n`)).toBe(true)
      expect(markdown).toContain(`- Author: ${(post.data.author as { name: string }).name}`)
      expect(markdown).toContain(
        `- Published: ${new Date(post.data.date as string).toISOString().slice(0, 10)}`
      )
      expect(markdown).toContain(`- Canonical: ${SITE_ORIGIN}/posts/${post.slug}/`)
      expect(plainBody(markdown)).toContain(plainBody(post.body))
      // No summaries, sales copy or boilerplate added around the post.
      expect(markdown).not.toMatch(/Key takeaways|Park Day Playbook|Topic:|not affiliated/)
      expect(markdown).not.toMatch(/<[a-z][^>]*>/i)
    }
  })

  it('publishes llms-full.txt with the product once and every post under one title', () => {
    const full = readDist('llms-full.txt')
    expect(full.match(/^# /gm) ?? []).toHaveLength(1)
    expect(full.match(new RegExp(`^## ${PRODUCT.name}$`, 'gm')) ?? []).toHaveLength(1)
    for (const post of getPublishedPosts()) {
      expect(full).toContain(`## ${post.data.title}`)
      expect(plainBody(full)).toContain(plainBody(post.body.replace(/^(#{1,5}) /gm, '$1# ')))
    }
  })

  it('states the same product facts on the page, in JSON, in JSON-LD and in llms.txt', () => {
    const record = getProductRecord()
    const json = JSON.parse(readDist('park-day-playbook.json')) as typeof record
    const llms = readDist('llms.txt')
    const pageText = visibleText(readRoute(PRODUCT_ROUTE))
    const offer = findJsonLdNode(readRoute(PRODUCT_ROUTE), 'Product')?.offers as Record<
      string,
      unknown
    >

    expect(json).toEqual(record)
    for (const fact of [
      PRODUCT.name,
      '$15',
      PRODUCT.format,
      PRODUCT.deliveryMethod!,
      PRODUCT_EDITION_LABEL,
      PRODUCT.refundPolicy!,
      PRODUCT.updatePolicy!,
      PRODUCT.supportNote,
    ]) {
      expect(pageText, fact).toContain(fact)
    }
    for (const fact of [PRODUCT.name, '$15', PRODUCT.format, PRODUCT_EDITION_LABEL]) {
      expect(llms, fact).toContain(fact)
    }
    expect(json.delivery).toBe(PRODUCT.deliveryMethod)
    expect(json.refunds).toBe(PRODUCT.refundPolicy)
    expect(json.buyUrl).toBe(PRODUCT_ETSY_LISTING_URL)
    expect(offer.url).toBe(json.buyUrl)
    expect(offer.price).toBe(json.price?.amount)
    expect(offer.priceCurrency).toBe(json.price?.currency)
  })

  it('points each post at its Markdown copy, and only posts have one', () => {
    for (const post of getPublishedPosts()) {
      expect(readRoute(`/posts/${post.slug}/`)).toContain(
        `<link rel="alternate" type="text/markdown" href="/posts/${post.slug}.md"`
      )
    }
    for (const route of ['/', PRODUCT_ROUTE, '/about/']) {
      expect(readRoute(route), route).not.toContain('type="text/markdown"')
    }
  })
})
