import type { APIRoute } from 'astro'
import { getPublishedPostsSorted } from '../lib/posts'
import { PRODUCT, PRODUCT_ROUTE, isPurchasableOffer } from '../lib/product'
import {
  ABOUT_ROUTE,
  AUTHOR_NAME,
  INDEPENDENCE_NOTICE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_ORIGIN,
} from '../lib/site'

export const prerender = true

export const GET: APIRoute = async () => {
  const posts = await getPublishedPostsSorted()
  const articleLines = posts.map(
    (post) =>
      `- [${post.data.title}](${new URL(`/posts/${post.slug}/`, SITE_ORIGIN)}): ${post.data.excerpt}`
  )
  const productStatus = isPurchasableOffer(PRODUCT.offer)
    ? `available as a ${PRODUCT.offer.price.display} digital download on Etsy (${PRODUCT.offer.checkoutUrl})`
    : 'not yet released'

  const body = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    `Author: [${AUTHOR_NAME}](${new URL(ABOUT_ROUTE, SITE_ORIGIN)})`,
    '',
    '## Main resources',
    '',
    `- [${PRODUCT.name}](${new URL(PRODUCT_ROUTE, SITE_ORIGIN)}): ${PRODUCT.description}`,
    `- [About and methodology](${new URL(ABOUT_ROUTE, SITE_ORIGIN)}): First-hand experience, source checks, and editorial boundaries.`,
    '',
    '## Product status and limits',
    '',
    `- The ${PRODUCT.name} is ${productStatus}.`,
    '- It provides planning strategy. It does not book Lightning Lanes or read live inventory.',
    `- ${INDEPENDENCE_NOTICE}`,
    '',
    '## Articles',
    '',
    ...articleLines,
    '',
    '## Canonical discovery',
    '',
    `- [Sitemap](${new URL('/sitemap-index.xml', SITE_ORIGIN)})`,
    `- [RSS feed](${new URL('/feed.xml', SITE_ORIGIN)})`,
    '',
    'This nonstandard file is a retrieval aid. Visible pages, structured data, the sitemap, and RSS remain canonical.',
    '',
  ].join('\n')

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  })
}
