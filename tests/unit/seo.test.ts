import { describe, expect, it } from 'vitest'
import type { PostEntry } from '../../src/lib/posts'
import {
  buildArticleJsonLd,
  buildBreadcrumbListNode,
  buildPostOpenGraph,
  buildProductPageJsonLd,
  serializeJsonLd,
} from '../../src/lib/seo'
import { PRODUCT, PRODUCT_FAQS, PRODUCT_SOCIAL_IMAGE } from '../../src/lib/product'
import {
  DEFAULT_OG_IMAGE_ALT,
  DEFAULT_OG_IMAGE_HEIGHT,
  DEFAULT_OG_IMAGE_PATH,
  DEFAULT_OG_IMAGE_WIDTH,
  SITE_ORIGIN,
} from '../../src/lib/site'

const defaults = {
  path: DEFAULT_OG_IMAGE_PATH,
  width: DEFAULT_OG_IMAGE_WIDTH,
  height: DEFAULT_OG_IMAGE_HEIGHT,
}

function makePost(data: Partial<PostEntry['data']> = {}): PostEntry {
  return {
    id: 'test',
    collection: 'posts',
    data: {
      title: 'Test post',
      excerpt: 'A short excerpt.',
      date: new Date('2026-01-15T00:00:00.000Z'),
      draft: false,
      author: { name: 'Tytus' },
      topic: { collection: 'topics', id: 'babies-and-toddlers' },
      playbook: 'end',
      ...data,
    },
  } as PostEntry
}

describe('post social metadata derivation', () => {
  it('uses the default OG image when a post has no cover', () => {
    const openGraph = buildPostOpenGraph(makePost(), SITE_ORIGIN, defaults)

    expect(openGraph.imageUrl).toBe(new URL(DEFAULT_OG_IMAGE_PATH, SITE_ORIGIN).toString())
    expect(openGraph.imageWidth).toBe(DEFAULT_OG_IMAGE_WIDTH)
    expect(openGraph.imageHeight).toBe(DEFAULT_OG_IMAGE_HEIGHT)
    expect(openGraph.imageAlt).toBe(DEFAULT_OG_IMAGE_ALT)
  })

  it('uses the cover file’s real dimensions when a cover exists', () => {
    const openGraph = buildPostOpenGraph(
      makePost({
        coverImage: {
          src: '/_astro/cover.hash.jpg',
          width: 1600,
          height: 900,
          format: 'jpg',
        } as PostEntry['data']['coverImage'],
        coverImageAlt: 'A first-party photograph of a park-day stroller setup.',
      }),
      SITE_ORIGIN,
      defaults
    )

    expect(openGraph.imageUrl).toBe(new URL('/_astro/cover.hash.jpg', SITE_ORIGIN).toString())
    expect(openGraph.imageWidth).toBe(1600)
    expect(openGraph.imageHeight).toBe(900)
    expect(openGraph.imageAlt).toBe('A first-party photograph of a park-day stroller setup.')
  })

  it('puts the derived social image into BlogPosting JSON-LD', () => {
    const post = makePost()
    const openGraph = buildPostOpenGraph(post, SITE_ORIGIN, defaults)
    const jsonLd = buildArticleJsonLd(post, `${SITE_ORIGIN}/posts/test/`, openGraph.imageUrl)

    expect(jsonLd['@type']).toBe('BlogPosting')
    expect(jsonLd.image).toBe(openGraph.imageUrl)
    expect(jsonLd.image).toBe(new URL(DEFAULT_OG_IMAGE_PATH, SITE_ORIGIN).toString())
  })

  it('uses the updated date as dateModified and a single-line description', () => {
    const post = makePost({
      excerpt: 'Line one.\nLine two.\n',
      updatedDate: new Date('2026-02-01T00:00:00.000Z'),
    })
    const jsonLd = buildArticleJsonLd(post, `${SITE_ORIGIN}/posts/test/`, 'https://x.test/i.png')

    expect(jsonLd.datePublished).toBe('2026-01-15T00:00:00.000Z')
    expect(jsonLd.dateModified).toBe('2026-02-01T00:00:00.000Z')
    expect(jsonLd.description).toBe('Line one. Line two.')
  })
})

describe('breadcrumbs and serialization', () => {
  it('numbers breadcrumb items from one with absolute URLs', () => {
    const node = buildBreadcrumbListNode(
      [
        { name: 'Home', path: '/' },
        { name: 'Babies and toddlers', path: '/topics/babies-and-toddlers/' },
      ],
      SITE_ORIGIN
    )
    expect(node.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Babies and toddlers',
        item: `${SITE_ORIGIN}/topics/babies-and-toddlers/`,
      },
    ])
  })

  it('cannot close its script element from inside content', () => {
    const serialized = serializeJsonLd({ headline: '</script><script>alert(1)</script>' })
    expect(serialized).not.toContain('</script>')
    expect(JSON.parse(serialized)).toEqual({ headline: '</script><script>alert(1)</script>' })
  })
})

describe('product structured data', () => {
  const canonicalUrl = `${SITE_ORIGIN}${PRODUCT.route}`
  const socialImageUrl = new URL(PRODUCT_SOCIAL_IMAGE.path, SITE_ORIGIN).toString()

  it('derives one Etsy Offer from the live product without fabricated reviews', () => {
    const jsonLd = buildProductPageJsonLd(PRODUCT, PRODUCT_FAQS, canonicalUrl, socialImageUrl)
    const productNode = jsonLd['@graph'].find((entry) => entry['@type'] === 'Product')

    expect(PRODUCT.offer.state).toBe('available')
    expect(productNode?.offers).toEqual({
      '@type': 'Offer',
      url: 'https://www.etsy.com/listing/4639373936/park-day-playbook-walt-disney-world',
      price: 15,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      seller: { '@type': 'Organization', name: 'DecodingTheParks' },
    })
    expect(productNode?.brand).toEqual({ '@type': 'Brand', name: 'Decoding the Parks' })
    expect(JSON.stringify(productNode)).toContain(canonicalUrl)
    expect(productNode).not.toHaveProperty('review')
    expect(productNode).not.toHaveProperty('aggregateRating')
    expect(JSON.stringify(productNode)).not.toMatch(/rating|review|priceValidUntil|shipping/i)
  })

  it('omits Offer and commercial claims for a coming-soon product', () => {
    const comingSoon = { ...PRODUCT, offer: { state: 'coming-soon' as const } }
    const jsonLd = buildProductPageJsonLd(comingSoon, PRODUCT_FAQS, canonicalUrl, socialImageUrl)
    const productNode = jsonLd['@graph'].find((entry) => entry['@type'] === 'Product')
    const serializedProduct = JSON.stringify(productNode)

    expect(productNode).toBeDefined()
    expect(productNode).not.toHaveProperty('offers')
    expect(productNode).not.toHaveProperty('review')
    expect(productNode).not.toHaveProperty('aggregateRating')
    expect(serializedProduct).not.toMatch(
      /"@type":"Offer"|price|availability|checkout|delivery|refund|rating|review/i
    )
  })
})
