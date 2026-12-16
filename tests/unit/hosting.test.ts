import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { MOVED_URLS, buildCloudflareRedirects } from '../../src/lib/redirects'
import { prefersMarkdown } from '../../worker/index'

const root = process.cwd()

describe('Cloudflare redirects', () => {
  it('lists moved URLs first, then one permanent slash rule per page', () => {
    const file = buildCloudflareRedirects(['/', '/about/', '/posts/a/', '/posts/', '/404.html'])
    expect(file).toBe(
      [
        '/lightning-lane-priority-planner /park-day-playbook/ 301',
        '/lightning-lane-priority-planner/ /park-day-playbook/ 301',
        '/posts / 301',
        '/posts/ / 301',
        '/about /about/ 301',
        '/posts/a /posts/a/ 301',
        '',
      ].join('\n')
    )
    // No pattern rules: /posts/:slug would also redirect /posts/<slug>.md.
    expect(file).not.toMatch(/[:*]/)
  })

  it('keeps vercel.json redirects and headers in step while both hosts exist', () => {
    const vercel = JSON.parse(readFileSync(path.join(root, 'vercel.json'), 'utf8')) as {
      redirects: { source: string; destination: string; statusCode: number }[]
      headers: { headers: { key: string; value: string }[] }[]
    }
    const literal = vercel.redirects.filter((rule) => !rule.source.includes(':path'))
    expect(literal.map(({ source, destination }) => ({ from: source, to: destination }))).toEqual(
      MOVED_URLS
    )
    expect(literal.every((rule) => rule.statusCode === 301)).toBe(true)

    const headersFile = readFileSync(path.join(root, 'public/_headers'), 'utf8')
    for (const { headers } of vercel.headers) {
      for (const { key, value } of headers) {
        expect(headersFile, key).toContain(`${key}: ${value}`)
      }
    }
  })

  it('labels every plain-text file as UTF-8, which Cloudflare does not do by default', () => {
    const headersFile = readFileSync(path.join(root, 'public/_headers'), 'utf8')
    for (const file of ['/llms.txt', '/llms-full.txt', '/robots.txt']) {
      const block = headersFile
        .split(/\n\s*\n/)
        .find((rule) => rule.split('\n').some((line) => line.trim() === file))
      expect(block, file).toContain('Content-Type: text/plain; charset=utf-8')
    }
  })
})

describe('Markdown negotiation', () => {
  it('serves Markdown only when the client prefers it', () => {
    expect(prefersMarkdown('text/markdown')).toBe(true)
    expect(prefersMarkdown('text/markdown, text/html;q=0.9')).toBe(true)
    expect(prefersMarkdown('text/html, text/markdown')).toBe(true)
    expect(prefersMarkdown('text/html, text/markdown;q=0.5')).toBe(false)
    expect(prefersMarkdown('text/markdown;q=0')).toBe(false)
    expect(prefersMarkdown('text/html,application/xhtml+xml,*/*;q=0.8')).toBe(false)
    expect(prefersMarkdown('*/*')).toBe(false)
    expect(prefersMarkdown(null)).toBe(false)
  })
})
