// Plain-text files for search engines and AI agents: llms.txt, llms-full.txt, the Markdown copy
// of each post, and robots.txt. Facts come from the owner modules, so they match the HTML pages.
import { getPostMarkdownPath, getPostPath, getPublishedPostsSorted, type PostEntry } from './posts'
import {
  PRODUCT,
  PRODUCT_EDITION_LABEL,
  PRODUCT_JSON_ROUTE,
  PRODUCT_ROUTE,
  isPurchasableOffer,
} from './product'
import {
  ABOUT_ROUTE,
  INDEPENDENCE_NOTICE,
  LLMS_FULL_ROUTE,
  SITEMAP_ROUTE,
  SITE_NAME,
  SITE_SUBJECTS,
  absoluteUrl,
  toIsoDate,
} from './site'

const SITE_SUMMARY = `A personal blog by Tytus about ${SITE_SUBJECTS}. The site sells one product, the Park Day Playbook.`

/** Make root-relative Markdown links absolute so the text stands alone outside the site. */
function absolutizeMarkdownLinks(markdown: string): string {
  return markdown.replace(/\]\(\/(?!\/)/g, `](${absoluteUrl('/')}`)
}

function productSummary(): string {
  const price = isPurchasableOffer(PRODUCT.offer)
    ? ` ${PRODUCT.offer.price.display} on Etsy, sold by the DecodingTheParks shop.`
    : ''
  return `${PRODUCT.format} for planning Lightning Lanes at the four Walt Disney World parks.${price} ${PRODUCT_EDITION_LABEL}. ${PRODUCT.limits}`
}

/** A post as Markdown: title, date, author, canonical URL, then the post body as written. */
export function buildPostMarkdown(post: PostEntry): string {
  return [
    `# ${post.data.title}`,
    '',
    `- Author: ${post.data.author.name}`,
    `- Published: ${toIsoDate(post.data.date)}`,
    ...(post.data.updatedDate ? [`- Updated: ${toIsoDate(post.data.updatedDate)}`] : []),
    `- Canonical: ${absoluteUrl(getPostPath(post.id))}`,
    '',
    absolutizeMarkdownLinks((post.body ?? '').trim()),
    '',
  ].join('\n')
}

export async function buildLlmsTxt(): Promise<string> {
  const posts = await getPublishedPostsSorted()
  return [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_SUMMARY}`,
    '',
    INDEPENDENCE_NOTICE,
    '',
    `## ${PRODUCT.name}`,
    '',
    `- [${PRODUCT.name}](${absoluteUrl(PRODUCT_ROUTE)}): ${productSummary()}`,
    `- [Product facts as JSON](${absoluteUrl(PRODUCT_JSON_ROUTE)})`,
    '',
    '## Posts',
    '',
    ...posts.map(
      (post) =>
        `- [${post.data.title}](${absoluteUrl(getPostPath(post.id))}): published ${toIsoDate(post.data.date)}. Markdown: ${absoluteUrl(getPostMarkdownPath(post.id))}`
    ),
    '',
    '## More',
    '',
    `- [About](${absoluteUrl(ABOUT_ROUTE)})`,
    `- [All posts in one file](${absoluteUrl(LLMS_FULL_ROUTE)})`,
    '',
  ].join('\n')
}

/** Nest a document under the llms-full.txt title: every heading drops one level. */
function demoteHeadings(markdown: string): string {
  return markdown.replace(/^(#{1,5}) /gm, '$1# ')
}

export async function buildLlmsFullTxt(): Promise<string> {
  const posts = await getPublishedPostsSorted()
  return [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_SUMMARY}`,
    '',
    INDEPENDENCE_NOTICE,
    '',
    `## ${PRODUCT.name}`,
    '',
    `${productSummary()} ${absoluteUrl(PRODUCT_ROUTE)}`,
    '',
    ...posts.map((post) => demoteHeadings(buildPostMarkdown(post))),
  ].join('\n')
}

/**
 * Search and AI crawlers named in robots.txt. Every crawler is allowed anyway (`User-agent: *`);
 * naming the major ones records that they are welcome if a default elsewhere changes.
 */
export const NAMED_CRAWLERS: readonly string[] = [
  'Googlebot',
  'Bingbot',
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
]

/**
 * Content signals (contentsignals.org): pages may appear in search results, be used to answer
 * questions in AI assistants, and be used to train AI models.
 */
export const CONTENT_SIGNAL = 'search=yes, ai-input=yes, ai-train=yes'

export function buildRobotsTxt(): string {
  return [
    '# Search engines and AI assistants may read, cite and learn from this site.',
    ...NAMED_CRAWLERS.map((crawler) => `User-agent: ${crawler}`),
    'User-agent: *',
    `Content-Signal: ${CONTENT_SIGNAL}`,
    'Allow: /',
    '',
    `Sitemap: ${absoluteUrl(SITEMAP_ROUTE)}`,
    '',
  ].join('\n')
}
