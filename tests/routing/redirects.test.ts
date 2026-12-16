import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { DIST_DIR, readDist } from '../helpers/dist'
import { SITE_ORIGIN } from '../../src/lib/site'
import {
  compileRoutes,
  loadVercelConfig,
  resolveRequest,
  type RouteResult,
} from '../../scripts/vercel-routing.ts'

interface LegacyUrl {
  path: string
  status: 200 | 301
  location?: string
}

const config = loadVercelConfig(process.cwd())
const routes = compileRoutes(config)
const legacy = JSON.parse(
  readFileSync(path.resolve(process.cwd(), 'tests/fixtures/legacy-urls.json'), 'utf8')
) as { urls: LegacyUrl[] }

function request(pathname: string, headers: Record<string, string> = {}): RouteResult {
  return resolveRequest(routes, DIST_DIR, pathname, headers)
}

describe('vercel.json routing against the build', () => {
  it('keeps Vercel’s build command on the full quality gate', () => {
    expect(config.buildCommand).toBe('npm run verify')
    expect(config.outputDirectory).toBe('dist')
  })

  it('serves every pre-redesign URL with a 200 or one 301 to a live page', () => {
    for (const url of legacy.urls) {
      const result = request(url.path)
      expect(result.status, url.path).toBe(url.status)
      if (url.status === 301) {
        expect(result.location, url.path).toBe(url.location)
        const target = request(url.location!)
        expect(target.status, `${url.path} -> ${url.location}`).toBe(200)
      }
    }
  })

  it('serves every sitemap URL directly with a 200', () => {
    const locs = [...readDist('sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
      m[1].replace(SITE_ORIGIN, '')
    )
    for (const route of locs) {
      expect(request(route).status, route).toBe(200)
    }
  })

  it('adds a trailing slash with a 301 but leaves files and Vercel endpoints alone', () => {
    expect(request('/articles')).toMatchObject({ status: 301, location: '/articles/' })
    expect(request('/topics/babies-and-toddlers')).toMatchObject({
      status: 301,
      location: '/topics/babies-and-toddlers/',
    })
    expect(request('/posts/baby-swap.md').status).toBe(200)
    expect(request('/park-day-playbook.json').status).toBe(200)
    expect(request('/_vercel/insights/view').status).not.toBe(301)
    expect(request('/_vercel/speed-insights/vitals').status).not.toBe(301)
  })

  it('returns the 404 page for unknown routes', () => {
    const result = request('/does-not-exist/')
    expect(result.status).toBe(404)
    expect(result.file).toBe(path.join(DIST_DIR, '404.html'))
  })

  it('labels Markdown and agent files and keeps them out of search results', () => {
    const markdown = request('/posts/baby-swap.md')
    expect(markdown.headers['Content-Type']).toBe('text/markdown; charset=utf-8')
    expect(markdown.headers['X-Robots-Tag']).toBe('noindex')
    expect(request('/park-day-playbook.md').headers['X-Robots-Tag']).toBe('noindex')
    expect(request('/park-day-playbook.json').headers['X-Robots-Tag']).toBe('noindex')
    expect(request('/llms.txt').headers['X-Robots-Tag']).toBe('noindex')
    expect(request('/llms-full.txt').headers['X-Robots-Tag']).toBe('noindex')
    expect(request('/posts/baby-swap/').headers['X-Robots-Tag']).toBeUndefined()
    expect(request('/robots.txt').headers['X-Robots-Tag']).toBeUndefined()
  })

  it('caches fingerprinted assets for a year', () => {
    const asset = readDist('index.html').match(/\/_astro\/[^"']+\.(?:css|webp|png|js)/)?.[0]
    expect(asset).toBeDefined()
    expect(request(asset!).headers['Cache-Control']).toBe('public, max-age=31536000, immutable')
  })
})
