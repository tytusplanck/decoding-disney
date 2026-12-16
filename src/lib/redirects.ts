// Permanent redirects, and the Cloudflare _redirects file built from them. This module is
// imported by astro.config.mjs, so it must not import astro:* modules.

export interface Redirect {
  from: string
  to: string
}

/** URLs that moved. vercel.json mirrors this list until the Vercel project is retired. */
export const MOVED_URLS: readonly Redirect[] = [
  { from: '/lightning-lane-priority-planner', to: '/park-day-playbook/' },
  { from: '/lightning-lane-priority-planner/', to: '/park-day-playbook/' },
  { from: '/posts', to: '/' },
  { from: '/posts/', to: '/' },
]

/**
 * Cloudflare's _redirects: the moved URLs, then one rule per page so that /about reaches /about/
 * with a permanent 301. (Cloudflare's own trailing-slash handling answers with a temporary 307.)
 * Pages are listed one by one because a pattern such as /posts/:slug would also catch the
 * /posts/<slug>.md files.
 */
export function buildCloudflareRedirects(pagePaths: readonly string[]): string {
  const moved = new Set(MOVED_URLS.map((redirect) => redirect.from))
  const slashRules = pagePaths
    .filter((path) => path !== '/' && path.endsWith('/'))
    .map((path) => ({ from: path.slice(0, -1), to: path }))
    .filter((redirect) => !moved.has(redirect.from))
    .sort((a, b) => a.from.localeCompare(b.from))
  return [...MOVED_URLS, ...slashRules].map(({ from, to }) => `${from} ${to} 301`).join('\n') + '\n'
}
