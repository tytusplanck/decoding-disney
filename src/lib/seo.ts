import { getPostExcerpt, getPostModifiedDate, type PostEntry } from './post-meta'
import {
  PRODUCT_BRAND,
  PRODUCT_SELLER,
  isPurchasableOffer,
  type ProductConfig,
  type ProductFaq,
} from './product'
import {
  ABOUT_ROUTE,
  AUTHOR_DESCRIPTION,
  AUTHOR_NAME,
  AUTHOR_SAME_AS,
  DEFAULT_OG_IMAGE_ALT,
  SITE_DESCRIPTION,
  SITE_LANGUAGE,
  SITE_NAME,
} from './site'

export interface OpenGraphDefaults {
  path: string
  width: number
  height: number
}

export interface PostOpenGraph {
  imageUrl: string
  imageWidth: number
  imageHeight: number
  imageAlt: string
  publishedTime: string
  modifiedTime: string
  authorName?: string
}

export type JsonLdNode = Record<string, unknown>

export interface JsonLdGraph {
  '@context': 'https://schema.org'
  '@graph': JsonLdNode[]
}

export interface BreadcrumbItem {
  name: string
  path: string
}

function buildAbsoluteUrl(pathname: string, siteOrigin: string): string {
  return new URL(pathname, siteOrigin).toString()
}

function normalizeCanonicalPath(pathname: string): string {
  if (pathname === '/' || pathname.endsWith('/')) return pathname
  if (/\/[^/]+\.[a-z0-9]+$/i.test(pathname)) return pathname
  return `${pathname}/`
}

export function buildCanonicalUrl(pathname: string, siteOrigin: string): string {
  return buildAbsoluteUrl(normalizeCanonicalPath(pathname), siteOrigin)
}

function graph(nodes: JsonLdNode[]): JsonLdGraph {
  return { '@context': 'https://schema.org', '@graph': nodes }
}

function websiteId(siteOrigin: string): string {
  return `${buildCanonicalUrl('/', siteOrigin)}#website`
}

function authorId(siteOrigin: string): string {
  return `${buildCanonicalUrl(ABOUT_ROUTE, siteOrigin)}#author`
}

function authorReference(siteOrigin: string) {
  return {
    '@type': 'Person' as const,
    '@id': authorId(siteOrigin),
    name: AUTHOR_NAME,
    url: buildCanonicalUrl(ABOUT_ROUTE, siteOrigin),
  }
}

function personNode(siteOrigin: string): JsonLdNode {
  return {
    ...authorReference(siteOrigin),
    description: AUTHOR_DESCRIPTION,
    ...(AUTHOR_SAME_AS.length ? { sameAs: [...AUTHOR_SAME_AS] } : {}),
  }
}

function websiteNode(siteOrigin: string): JsonLdNode {
  const homeUrl = buildCanonicalUrl('/', siteOrigin)
  return {
    '@type': 'WebSite',
    '@id': websiteId(siteOrigin),
    name: SITE_NAME,
    url: homeUrl,
    description: SITE_DESCRIPTION,
    inLanguage: SITE_LANGUAGE,
    publisher: { '@id': authorId(siteOrigin) },
  }
}

export function buildPostOpenGraph(
  post: PostEntry,
  siteOrigin: string,
  defaults: OpenGraphDefaults
): PostOpenGraph {
  const shared = {
    publishedTime: post.data.date.toISOString(),
    modifiedTime: getPostModifiedDate(post).toISOString(),
    authorName: post.data.author.name,
  }

  if (post.data.ogImage?.url) {
    return {
      imageUrl: buildAbsoluteUrl(post.data.ogImage.url, siteOrigin),
      imageWidth: post.data.ogImage.width ?? defaults.width,
      imageHeight: post.data.ogImage.height ?? defaults.height,
      imageAlt: post.data.coverImageAlt ?? DEFAULT_OG_IMAGE_ALT,
      ...shared,
    }
  }

  if (post.data.coverImage) {
    return {
      imageUrl: buildAbsoluteUrl(post.data.coverImage.src, siteOrigin),
      imageWidth: post.data.coverImage.width,
      imageHeight: post.data.coverImage.height,
      imageAlt: post.data.coverImageAlt ?? DEFAULT_OG_IMAGE_ALT,
      ...shared,
    }
  }

  return {
    imageUrl: buildAbsoluteUrl(defaults.path, siteOrigin),
    imageWidth: defaults.width,
    imageHeight: defaults.height,
    imageAlt: DEFAULT_OG_IMAGE_ALT,
    ...shared,
  }
}

/** schema.org BreadcrumbList; the visible breadcrumb trail must use the same items. */
export function buildBreadcrumbListNode(
  items: readonly BreadcrumbItem[],
  siteOrigin: string
): JsonLdNode {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: buildCanonicalUrl(item.path, siteOrigin),
    })),
  }
}

export function buildArticleJsonLd(
  post: PostEntry,
  canonicalUrl: string,
  ogImageUrl: string,
  options: { section?: string } = {}
): JsonLdNode {
  const siteOrigin = new URL(canonicalUrl).origin
  return {
    '@type': 'BlogPosting',
    '@id': `${canonicalUrl}#article`,
    headline: post.data.title,
    description: getPostExcerpt(post),
    datePublished: post.data.date.toISOString(),
    dateModified: getPostModifiedDate(post).toISOString(),
    image: ogImageUrl,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    inLanguage: SITE_LANGUAGE,
    ...(options.section ? { articleSection: options.section } : {}),
    ...(post.data.keywords?.length ? { keywords: post.data.keywords.join(', ') } : {}),
    author: authorReference(siteOrigin),
    publisher: { '@id': authorId(siteOrigin) },
    isPartOf: { '@id': websiteId(siteOrigin) },
  }
}

export function buildPostPageJsonLd(
  post: PostEntry,
  canonicalUrl: string,
  ogImageUrl: string,
  breadcrumbs: readonly BreadcrumbItem[],
  section?: string
): JsonLdGraph {
  const siteOrigin = new URL(canonicalUrl).origin
  return graph([
    buildArticleJsonLd(post, canonicalUrl, ogImageUrl, { section }),
    buildBreadcrumbListNode(breadcrumbs, siteOrigin),
  ])
}

export function buildHomePageJsonLd(siteOrigin: string): JsonLdGraph {
  return graph([websiteNode(siteOrigin), personNode(siteOrigin)])
}

export function buildAboutPageJsonLd(siteOrigin: string): JsonLdGraph {
  const aboutUrl = buildCanonicalUrl(ABOUT_ROUTE, siteOrigin)

  return graph([
    {
      '@type': 'AboutPage',
      '@id': `${aboutUrl}#page`,
      name: `About ${SITE_NAME}`,
      url: aboutUrl,
      mainEntity: authorId(siteOrigin),
      isPartOf: { '@id': websiteId(siteOrigin) },
    },
    personNode(siteOrigin),
  ])
}

export function buildCollectionPageJsonLd(input: {
  name: string
  description: string
  canonicalUrl: string
  items: readonly { name: string; path: string }[]
  breadcrumbs?: readonly BreadcrumbItem[]
}): JsonLdGraph {
  const siteOrigin = new URL(input.canonicalUrl).origin
  const nodes: JsonLdNode[] = [
    {
      '@type': 'CollectionPage',
      '@id': `${input.canonicalUrl}#page`,
      name: input.name,
      description: input.description,
      url: input.canonicalUrl,
      inLanguage: SITE_LANGUAGE,
      isPartOf: { '@id': websiteId(siteOrigin) },
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: input.items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.name,
          url: buildCanonicalUrl(item.path, siteOrigin),
        })),
      },
    },
  ]
  if (input.breadcrumbs?.length) {
    nodes.push(buildBreadcrumbListNode(input.breadcrumbs, siteOrigin))
  }
  return graph(nodes)
}

export function buildProductPageJsonLd(
  product: ProductConfig,
  faqs: readonly ProductFaq[],
  canonicalUrl: string,
  socialImageUrl: string,
  screenshotUrls: readonly string[] = []
): JsonLdGraph {
  const productNode: JsonLdNode = {
    '@type': 'Product',
    '@id': `${canonicalUrl}#product`,
    name: product.name,
    description: product.description,
    url: canonicalUrl,
    image: [socialImageUrl, ...screenshotUrls],
    category: 'Walt Disney World planning spreadsheet',
    brand: {
      '@type': 'Brand',
      name: PRODUCT_BRAND,
    },
  }

  if (isPurchasableOffer(product.offer)) {
    productNode.offers = {
      '@type': 'Offer',
      url: product.offer.checkoutUrl,
      price: product.offer.price.amount,
      priceCurrency: product.offer.price.currency,
      availability: 'https://schema.org/InStock',
      seller: {
        '@type': 'Organization',
        name: PRODUCT_SELLER.name,
        ...(PRODUCT_SELLER.shopUrl ? { url: PRODUCT_SELLER.shopUrl } : {}),
      },
    }
  }

  return graph([
    productNode,
    {
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
  ])
}

/** Serialize JSON-LD for an inline script without letting content close the script element. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
}
