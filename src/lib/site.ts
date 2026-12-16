export const SITE_NAME = 'Decoding Disney'
export const SITE_WORDMARK = 'Decoding Disney.'
export const SITE_DESCRIPTION =
  'Practical Walt Disney World planning from Tytus, grounded in first-hand family experience, current sources, and clear strategy.'
/** Home page promise and lede, split from SITE_DESCRIPTION so the two never drift apart. */
export const SITE_PROMISE = 'Practical Walt Disney World planning'
export const SITE_PROMISE_LEDE =
  'Grounded in first-hand family experience, current sources, and clear strategy.'
export const SITE_HOME_TITLE = `${SITE_NAME}: ${SITE_PROMISE}`
export const SITE_ORIGIN = 'https://decodingdisney.com'
export const SITE_LANGUAGE = 'en-US'
export const CONTACT_EMAIL = 'hello@decodingdisney.com'
export const AUTHOR_NAME = 'Tytus'
export const AUTHOR_DESCRIPTION =
  'Tytus writes Decoding Disney from first-hand family trips and source-checked Walt Disney World planning research.'
/**
 * Public profiles that identify Tytus (Substack, social accounts). Add only URLs that exist and
 * that you control; they become schema.org sameAs links.
 */
export const AUTHOR_SAME_AS: readonly string[] = []
export const INDEPENDENCE_NOTICE =
  'Decoding Disney is an independent, unofficial planning resource and is not affiliated with, endorsed by, or sponsored by Disney.'

/**
 * Paste the free Substack subscribe URL here (for example https://name.substack.com/subscribe).
 * While it is null, the newsletter page says the newsletter is not open yet and is not indexed.
 */
export const NEWSLETTER_URL: string | null = null

/** Header navigation entries that can be marked as the current page. */
export type ActivePage = 'playbook' | 'articles' | 'start' | 'about'

// Routes for site-level pages. Post, topic and product routes live in their owner modules.
export const HOME_ROUTE = '/'
export const ABOUT_ROUTE = '/about/'
export const ARTICLES_ROUTE = '/articles/'
export const START_ROUTE = '/start-here/'
export const NEWSLETTER_ROUTE = '/newsletter/'
export const DISCLOSURES_ROUTE = '/disclosures/'
export const FEED_ROUTE = '/feed.xml'
export const SITEMAP_ROUTE = '/sitemap-index.xml'
export const LLMS_ROUTE = '/llms.txt'
export const LLMS_FULL_ROUTE = '/llms-full.txt'

export const DEFAULT_OG_IMAGE_PATH = '/og/default-og.png'
export const DEFAULT_OG_IMAGE_WIDTH = 1200
export const DEFAULT_OG_IMAGE_HEIGHT = 630
export const DEFAULT_OG_IMAGE_ALT = 'Decoding Disney. Practical Disney planning, clearly explained.'

export function absoluteUrl(pathname: string): string {
  return new URL(pathname, SITE_ORIGIN).toString()
}

const longDate = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
const shortDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

/** Content dates are calendar dates stored at UTC midnight; format them in UTC so they never shift. */
export function formatDate(date: Date, style: 'long' | 'short' = 'long'): string {
  return (style === 'long' ? longDate : shortDate).format(date)
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}
