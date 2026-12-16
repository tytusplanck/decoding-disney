// Plain-text surfaces for search engines and AI agents: Markdown twins, llms.txt, robots.txt.
// Everything here derives from the owner modules, so the facts match the HTML pages.
import {
  getPostExcerpt,
  getPostMarkdownPath,
  getPostPath,
  getPublishedPostsSorted,
  type PostEntry,
} from './posts'
import {
  PRODUCT,
  PRODUCT_EDITION_LABEL,
  PRODUCT_FAQS,
  PRODUCT_HERO_DEFINITION,
  PRODUCT_JSON_ROUTE,
  PRODUCT_MARKDOWN_ROUTE,
  PRODUCT_BRAND,
  PRODUCT_ROUTE,
  PRODUCT_SELLER_NOTE,
  PRODUCT_TAGLINE,
  PRODUCT_VALUE,
  getProductFactRows,
  getProductPrimaryCta,
  isPurchasableOffer,
} from './product'
import {
  ABOUT_ROUTE,
  AUTHOR_NAME,
  DISCLOSURES_ROUTE,
  FEED_ROUTE,
  INDEPENDENCE_NOTICE,
  LLMS_FULL_ROUTE,
  SITEMAP_ROUTE,
  SITE_DESCRIPTION,
  SITE_NAME,
  START_ROUTE,
  absoluteUrl,
  toIsoDate,
} from './site'
import { getPostTopic, getTopicPath, getVisibleTopicsWithPosts } from './topics'

/** Make root-relative Markdown links absolute so the text stands alone outside the site. */
function absolutizeMarkdownLinks(markdown: string): string {
  return markdown.replace(/\]\(\/(?!\/)/g, `](${absoluteUrl('/')}`)
}

function productBuyLine(): string | null {
  const cta = getProductPrimaryCta(PRODUCT)
  return cta ? `[${cta.label}](${cta.href}). ${PRODUCT_SELLER_NOTE}` : null
}

export function buildProductCardMarkdown(): string {
  const price = isPurchasableOffer(PRODUCT.offer) ? ` ${PRODUCT.offer.price.display}.` : ''
  return `**${PRODUCT.name}** from ${SITE_NAME}: ${PRODUCT_TAGLINE}${price} ${PRODUCT_EDITION_LABEL}. Details: ${absoluteUrl(PRODUCT_ROUTE)}`
}

export async function buildPostMarkdown(post: PostEntry): Promise<string> {
  const topic = await getPostTopic(post)
  const meta = [
    `- Author: [${post.data.author.name}](${absoluteUrl(ABOUT_ROUTE)})`,
    `- Published: ${toIsoDate(post.data.date)}`,
    ...(post.data.updatedDate ? [`- Updated: ${toIsoDate(post.data.updatedDate)}`] : []),
    ...(topic ? [`- Topic: [${topic.data.title}](${absoluteUrl(getTopicPath(topic.id))})`] : []),
    `- Canonical: ${absoluteUrl(getPostPath(post.id))}`,
  ]
  const takeaways = post.data.takeaways?.length
    ? ['## Key takeaways', '', ...post.data.takeaways.map((item) => `- ${item}`), '']
    : []
  const productCard = post.data.playbook === 'none' ? [] : [buildProductCardMarkdown(), '']

  return [
    `# ${post.data.title}`,
    '',
    `> ${getPostExcerpt(post)}`,
    '',
    ...meta,
    '',
    ...takeaways,
    absolutizeMarkdownLinks((post.body ?? '').trim()),
    '',
    '---',
    '',
    ...productCard,
    INDEPENDENCE_NOTICE,
    '',
  ].join('\n')
}

export function buildProductMarkdown(): string {
  const { included, purchase } = getProductFactRows()
  const buy = productBuyLine()
  return [
    `# ${PRODUCT.name}`,
    '',
    `> ${PRODUCT_TAGLINE}`,
    '',
    PRODUCT_VALUE,
    '',
    PRODUCT_HERO_DEFINITION,
    '',
    ...(buy ? [`- Buy: ${buy}`] : []),
    `- Brand: ${PRODUCT_BRAND}. Published by ${SITE_NAME}.`,
    `- Canonical: ${absoluteUrl(PRODUCT_ROUTE)}`,
    `- Structured facts: ${absoluteUrl(PRODUCT_JSON_ROUTE)}`,
    '',
    '## What’s included',
    '',
    ...included.map(([label, value]) => `- ${label}: ${value}`),
    '',
    '## What it doesn’t do',
    '',
    PRODUCT.limits,
    '',
    '## Delivery, refunds, updates and support',
    '',
    ...purchase.map(([label, value]) => `- ${label}: ${value}`),
    '',
    '## Before you buy',
    '',
    ...PRODUCT_FAQS.flatMap((faq) => [`### ${faq.question}`, '', faq.answer, '']),
    '---',
    '',
    INDEPENDENCE_NOTICE,
    '',
  ].join('\n')
}

export async function buildLlmsTxt(): Promise<string> {
  const posts = await getPublishedPostsSorted()
  const topics = (await getVisibleTopicsWithPosts()).filter(({ topic }) => !topic.data.draft)
  const productStatus = isPurchasableOffer(PRODUCT.offer)
    ? `available as a ${PRODUCT.offer.price.display} digital download on Etsy (${PRODUCT.offer.checkoutUrl})`
    : 'not yet released'

  return [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    `Written by ${AUTHOR_NAME}. ${INDEPENDENCE_NOTICE}`,
    '',
    `## ${PRODUCT.name}`,
    '',
    `- [${PRODUCT.name}](${absoluteUrl(PRODUCT_ROUTE)}): ${PRODUCT_TAGLINE} ${PRODUCT_HERO_DEFINITION}`,
    `- [Product facts in Markdown](${absoluteUrl(PRODUCT_MARKDOWN_ROUTE)}): price, format, coverage, edition, delivery, refunds, and support.`,
    `- [Product facts in JSON](${absoluteUrl(PRODUCT_JSON_ROUTE)}): the same facts, machine-readable.`,
    '',
    `The ${PRODUCT.name} is ${productStatus}. ${PRODUCT_SELLER_NOTE} Format: ${PRODUCT.format}. Edition: ${PRODUCT_EDITION_LABEL}. ${PRODUCT.limits}`,
    '',
    '## Topics',
    '',
    ...topics.map(
      ({ topic }) =>
        `- [${topic.data.title}](${absoluteUrl(getTopicPath(topic.id))}): ${topic.data.description}`
    ),
    '',
    '## Articles',
    '',
    ...posts.map(
      (post) =>
        `- [${post.data.title}](${absoluteUrl(getPostPath(post.id))}): ${getPostExcerpt(post)} Markdown: ${absoluteUrl(getPostMarkdownPath(post.id))}`
    ),
    '',
    '## About',
    '',
    `- [About and methodology](${absoluteUrl(ABOUT_ROUTE)}): First-hand experience, source checks, and editorial boundaries.`,
    `- [Disclosures](${absoluteUrl(DISCLOSURES_ROUTE)}): Independence, how the site makes money, and privacy.`,
    `- [Start here](${absoluteUrl(START_ROUTE)}): The best pages for a first visit.`,
    '',
    '## Optional',
    '',
    `- [Full text of every article](${absoluteUrl(LLMS_FULL_ROUTE)})`,
    `- [Sitemap](${absoluteUrl(SITEMAP_ROUTE)})`,
    `- [RSS feed](${absoluteUrl(FEED_ROUTE)})`,
    '',
    'This nonstandard file is a retrieval aid. Visible pages, structured data, the sitemap, and RSS remain canonical.',
    '',
  ].join('\n')
}

/** Nest a document under the llms-full.txt title: every heading drops one level. */
function demoteHeadings(markdown: string): string {
  return markdown.replace(/^(#{1,5}) /gm, '$1# ')
}

export async function buildLlmsFullTxt(): Promise<string> {
  const posts = await getPublishedPostsSorted()
  const articles = await Promise.all(posts.map(buildPostMarkdown))
  return [
    `# ${SITE_NAME}: full text`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    `Written by ${AUTHOR_NAME}. ${INDEPENDENCE_NOTICE} Each section below is also published on its own page; cite the canonical URL listed in each section.`,
    '',
    demoteHeadings(buildProductMarkdown()),
    ...articles.map(demoteHeadings),
  ].join('\n')
}

/** Crawlers named in robots.txt. All are allowed; naming them makes the policy explicit. */
export const NAMED_CRAWLERS = [
  'Googlebot',
  'Bingbot',
  'Applebot',
  'DuckDuckBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'Claude-SearchBot',
  'Claude-User',
  'ClaudeBot',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'Amazonbot',
  'Meta-ExternalAgent',
  'DuckAssistBot',
  'MistralAI-User',
  'CCBot',
] as const

export function buildRobotsTxt(): string {
  return [
    `# ${SITE_NAME} welcomes search engines and AI agents.`,
    `# Plain-text guide for agents: ${absoluteUrl('/llms.txt')}`,
    '',
    'User-agent: *',
    'Allow: /',
    '',
    '# Named so the policy is explicit; the rule above already allows them.',
    ...NAMED_CRAWLERS.map((name) => `User-agent: ${name}`),
    'Allow: /',
    '',
    `Sitemap: ${absoluteUrl(SITEMAP_ROUTE)}`,
    '',
  ].join('\n')
}
