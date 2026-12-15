import type { PostEntry } from './posts'
import { isPurchasableOffer, type ProductConfig, type ProductFaq } from './product'
import {
  ABOUT_ROUTE,
  AUTHOR_DESCRIPTION,
  AUTHOR_NAME,
  DEFAULT_OG_IMAGE_ALT,
  SITE_DESCRIPTION,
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

export interface ArticleJsonLd {
  '@context': 'https://schema.org'
  '@type': 'Article'
  headline: string
  description: string
  datePublished: string
  dateModified: string
  image: string
  mainEntityOfPage: string
  author?: {
    '@type': 'Person'
    name: string
    url: string
  }
  publisher?: {
    '@type': 'Person'
    name: string
    url: string
  }
}

export interface ProductPageJsonLd {
  '@context': 'https://schema.org'
  '@graph': Record<string, unknown>[]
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

export function buildPostOpenGraph(
  post: PostEntry,
  siteOrigin: string,
  defaults: OpenGraphDefaults
): PostOpenGraph {
  const modifiedDate = post.data.updatedDate ?? post.data.date
  const shared = {
    publishedTime: post.data.date.toISOString(),
    modifiedTime: modifiedDate.toISOString(),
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

export function buildArticleJsonLd(
  post: PostEntry,
  canonicalUrl: string,
  ogImageUrl: string
): ArticleJsonLd {
  const modifiedDate = post.data.updatedDate ?? post.data.date
  const authorUrl = new URL(ABOUT_ROUTE, canonicalUrl).toString()
  const author = post.data.author?.name
    ? { '@type': 'Person' as const, name: post.data.author.name, url: authorUrl }
    : undefined
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.data.title,
    description: post.data.excerpt,
    datePublished: post.data.date.toISOString(),
    dateModified: modifiedDate.toISOString(),
    image: ogImageUrl,
    mainEntityOfPage: canonicalUrl,
    author,
    publisher: author,
  }
}

export function buildHomePageJsonLd(siteOrigin: string): ProductPageJsonLd {
  const homeUrl = buildCanonicalUrl('/', siteOrigin)
  const authorUrl = buildCanonicalUrl(ABOUT_ROUTE, siteOrigin)

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${homeUrl}#website`,
        name: SITE_NAME,
        url: homeUrl,
        description: SITE_DESCRIPTION,
        publisher: { '@id': `${authorUrl}#author` },
      },
      {
        '@type': 'Person',
        '@id': `${authorUrl}#author`,
        name: AUTHOR_NAME,
        url: authorUrl,
        description: AUTHOR_DESCRIPTION,
      },
    ],
  }
}

export function buildAboutPageJsonLd(siteOrigin: string): ProductPageJsonLd {
  const aboutUrl = buildCanonicalUrl(ABOUT_ROUTE, siteOrigin)

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        '@id': `${aboutUrl}#page`,
        name: `About ${SITE_NAME}`,
        url: aboutUrl,
        mainEntity: `${aboutUrl}#author`,
      },
      {
        '@type': 'Person',
        '@id': `${aboutUrl}#author`,
        name: AUTHOR_NAME,
        url: aboutUrl,
        description: AUTHOR_DESCRIPTION,
      },
    ],
  }
}

export function buildProductPageJsonLd(
  product: ProductConfig,
  faqs: readonly ProductFaq[],
  canonicalUrl: string,
  socialImageUrl: string
): ProductPageJsonLd {
  const productNode: Record<string, unknown> = {
    '@type': 'Product',
    '@id': `${canonicalUrl}#product`,
    name: product.name,
    description: product.description,
    url: canonicalUrl,
    image: socialImageUrl,
    category: 'Walt Disney World planning spreadsheet',
    brand: {
      '@type': 'Brand',
      name: 'Decoding Disney',
    },
  }

  if (isPurchasableOffer(product.offer)) {
    productNode.offers = {
      '@type': 'Offer',
      url: product.offer.checkoutUrl,
      price: product.offer.price.amount,
      priceCurrency: product.offer.price.currency,
      availability: 'https://schema.org/InStock',
    }
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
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
    ],
  }
}
