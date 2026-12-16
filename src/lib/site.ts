export const SITE_NAME = 'Decoding Disney'
export const SITE_WORDMARK = 'Decoding Disney.'
/** What Tytus writes about, in his words. Used on Home and About and in every site summary. */
export const SITE_SUBJECTS = 'Walt Disney World, theme parks, and broader Disney topics'
export const SITE_DESCRIPTION = `Posts by Tytus about ${SITE_SUBJECTS}, plus the Park Day Playbook, a Lightning Lane planning spreadsheet.`
export const SITE_ORIGIN = 'https://decodingdisney.com'
export const SITE_LANGUAGE = 'en-US'
export const AUTHOR_NAME = 'Tytus'
/**
 * Public profiles that identify Tytus (Substack, social accounts). Add only URLs that exist and
 * that you control; they become schema.org sameAs links.
 */
export const AUTHOR_SAME_AS: readonly string[] = []
export const INDEPENDENCE_NOTICE =
  'Decoding Disney is a personal site and is not affiliated with or endorsed by Disney.'

/** Header navigation entries that can be marked as the current page. */
export type ActivePage = 'playbook' | 'about'

// Routes for site-level pages. Post and product routes live in their owner modules.
export const HOME_ROUTE = '/'
export const ABOUT_ROUTE = '/about/'
export const FEED_ROUTE = '/feed.xml'
export const SITEMAP_ROUTE = '/sitemap-index.xml'
export const LLMS_ROUTE = '/llms.txt'
export const LLMS_FULL_ROUTE = '/llms-full.txt'

/**
 * True only when Vercel builds the site. Vercel's analytics scripts exist only on Vercel, so pages
 * include them only then. Remove this, and the scripts, when the Vercel project is retired.
 */
export const BUILT_ON_VERCEL = process.env.VERCEL === '1'

export const DEFAULT_OG_IMAGE_PATH = '/og/default-og.png'
export const DEFAULT_OG_IMAGE_WIDTH = 1200
export const DEFAULT_OG_IMAGE_HEIGHT = 630
export const DEFAULT_OG_IMAGE_ALT = 'Decoding Disney'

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
