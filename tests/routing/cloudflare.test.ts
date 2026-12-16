// Runs the built site in Cloudflare's local runtime (workerd, through wrangler) and checks the
// redirects, headers, 404 handling and Markdown negotiation that production will serve.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { unstable_startWorker } from 'wrangler'
import { DIST_DIR, readDist } from '../helpers/dist'
import { getPublishedPosts } from '../helpers/content'
import { SITE_ORIGIN } from '../../src/lib/site'

interface LegacyUrl {
  path: string
  status: 200 | 301
  location?: string
}

const legacy = JSON.parse(
  readFileSync(path.resolve(process.cwd(), 'tests/fixtures/legacy-urls.json'), 'utf8')
) as { urls: LegacyUrl[] }

let worker: Awaited<ReturnType<typeof unstable_startWorker>>
let origin: URL

async function request(pathname: string, headers: Record<string, string> = {}) {
  return worker.fetch(new URL(pathname, origin), { headers, redirect: 'manual' })
}

function location(response: { headers: { get(name: string): string | null } }): string | null {
  const value = response.headers.get('Location')
  return value ? value.replace(origin.origin, '') : null
}

beforeAll(async () => {
  worker = await unstable_startWorker({
    config: 'wrangler.jsonc',
    dev: { server: { port: 0 }, inspector: false, logLevel: 'none' },
  })
  await worker.ready
  origin = new URL(String(await worker.url))
}, 60_000)

afterAll(async () => {
  await worker?.dispose()
}, 30_000)

describe('Cloudflare routing against the build', () => {
  it('serves every pre-redesign URL with a 200 or one 301 to a live page', async () => {
    for (const url of legacy.urls) {
      const response = await request(url.path)
      expect(response.status, url.path).toBe(url.status)
      if (url.status === 301) {
        expect(location(response), url.path).toBe(url.location)
        expect((await request(url.location!)).status, `${url.path} -> ${url.location}`).toBe(200)
      }
    }
  })

  it('serves every sitemap URL with a 200 and its slash-less form with a permanent 301', async () => {
    const locs = [...readDist('sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
      m[1].replace(SITE_ORIGIN, '')
    )
    for (const route of locs) {
      expect((await request(route)).status, route).toBe(200)
      if (route === '/') continue
      const slashless = await request(route.slice(0, -1))
      expect(slashless.status, route).toBe(301)
      expect(location(slashless), route).toBe(route)
    }
  })

  it('serves Markdown copies and agent files without redirecting them', async () => {
    for (const post of getPublishedPosts()) {
      expect((await request(`/posts/${post.slug}.md`)).status, post.slug).toBe(200)
    }
    for (const file of ['/llms.txt', '/llms-full.txt', '/park-day-playbook.json', '/feed.xml']) {
      expect((await request(file)).status, file).toBe(200)
    }
  })

  it('serves every site link in llms.txt with a 200', async () => {
    const links = [...readDist('llms.txt').matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)]
      .map((match) => match[1])
      .filter((link) => link.startsWith(SITE_ORIGIN))
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) {
      expect((await request(new URL(link).pathname)).status, link).toBe(200)
    }
  })

  it('returns the 404 page for unknown routes and never serves its rule files', async () => {
    for (const pathname of [
      '/does-not-exist/',
      '/posts/does-not-exist',
      '/_redirects',
      '/_headers',
    ]) {
      const response = await request(pathname)
      expect(response.status, pathname).toBe(404)
    }
    const page = await request('/does-not-exist/')
    expect(await page.text()).toContain('Page not found')
  })

  it('labels Markdown and agent files, keeps them out of search and caches assets', async () => {
    const markdown = await request('/posts/baby-swap.md')
    expect(markdown.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8')
    expect(markdown.headers.get('X-Robots-Tag')).toBe('noindex')
    for (const file of ['/llms.txt', '/llms-full.txt']) {
      const response = await request(file)
      expect(response.headers.get('X-Robots-Tag'), file).toBe('noindex')
      expect(response.headers.get('Content-Type'), file).toBe('text/plain; charset=utf-8')
    }
    expect((await request('/robots.txt')).headers.get('Content-Type')).toBe(
      'text/plain; charset=utf-8'
    )
    const json = await request('/park-day-playbook.json')
    expect(json.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(json.headers.get('Access-Control-Allow-Origin')).toBe('*')

    const home = await request('/')
    expect(home.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(home.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
    expect(home.headers.get('X-Robots-Tag')).toBeNull()
    expect((await request('/robots.txt')).headers.get('X-Robots-Tag')).toBeNull()

    const asset = readDist('park-day-playbook/index.html').match(/\/_astro\/[^"' ]+\.webp/)?.[0]
    expect(asset).toBeDefined()
    expect((await request(asset!)).headers.get('Cache-Control')).toBe(
      'public, max-age=31536000, immutable'
    )
  })

  it('answers a request for Markdown on a post page with the post’s Markdown copy', async () => {
    for (const post of getPublishedPosts()) {
      const response = await request(`/posts/${post.slug}/`, {
        Accept: 'text/markdown, text/html;q=0.9',
      })
      expect(response.status, post.slug).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8')
      expect(response.headers.get('Content-Location')).toBe(`/posts/${post.slug}.md`)
      expect(response.headers.get('Vary')).toContain('Accept')
      // Served at the canonical page URL, so it must stay indexable.
      expect(response.headers.get('X-Robots-Tag')).toBeNull()
      expect(await response.text()).toBe(readDist(`posts/${post.slug}.md`))
    }
  })

  it('keeps serving HTML to browsers and to every page that is not a post', async () => {
    const browser = await request('/posts/baby-swap/', {
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    })
    expect(browser.headers.get('Content-Type')).toBe('text/html; charset=utf-8')
    expect(browser.headers.get('Vary')).toContain('Accept')
    expect(await browser.text()).toBe(
      readFileSync(path.join(DIST_DIR, 'posts/baby-swap/index.html'), 'utf8')
    )

    for (const route of ['/', '/park-day-playbook/', '/about/']) {
      const response = await request(route, { Accept: 'text/markdown' })
      expect(response.headers.get('Content-Type'), route).toBe('text/html; charset=utf-8')
    }
  })
})
