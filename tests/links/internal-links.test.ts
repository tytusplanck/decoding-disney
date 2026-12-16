import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  DIST_DIR,
  fileRoute,
  findTags,
  internalHrefs,
  listHtmlFiles,
  readDist,
} from '../helpers/dist'
import { SITE_ORIGIN } from '../../src/lib/site'

function resolveLinkPath(href: string): string | undefined {
  const cleanHref = href.split('#')[0]?.split('?')[0] ?? ''
  if (!cleanHref) return undefined
  const basePath = path.join(DIST_DIR, cleanHref.slice(1))
  return path.extname(cleanHref) ? basePath : path.join(basePath, 'index.html')
}

describe('internal link integrity', () => {
  it('keeps all internal anchor href targets valid in built HTML', () => {
    const brokenLinks: string[] = []

    for (const htmlFile of listHtmlFiles()) {
      const html = readFileSync(htmlFile, 'utf8')
      for (const href of internalHrefs(html)) {
        const resolvedPath = resolveLinkPath(href)
        if (resolvedPath && !existsSync(resolvedPath)) {
          brokenLinks.push(`${path.relative(DIST_DIR, htmlFile)} -> ${href}`)
        }
      }
    }

    expect(brokenLinks).toEqual([])
  })

  it('points every image src and srcset candidate at a file in the build', () => {
    const missing: string[] = []
    for (const htmlFile of listHtmlFiles()) {
      for (const img of findTags(readFileSync(htmlFile, 'utf8'), 'img')) {
        const candidates = [
          img.get('src') ?? '',
          ...(img.get('srcset') ?? '').split(',').map((part) => part.trim().split(/\s+/)[0]),
        ].filter((url) => url.startsWith('/') && !url.startsWith('//'))
        expect(candidates.length, fileRoute(htmlFile)).toBeGreaterThan(0)
        for (const url of candidates) {
          if (!existsSync(path.join(DIST_DIR, url.slice(1)))) {
            missing.push(`${fileRoute(htmlFile)} -> ${url}`)
          }
        }
      }
    }
    expect(missing).toEqual([])
  })

  it('uses trailing-slash page links so no internal link needs a redirect', () => {
    for (const htmlFile of listHtmlFiles()) {
      for (const href of internalHrefs(readFileSync(htmlFile, 'utf8'))) {
        const clean = href.split('#')[0].split('?')[0]
        if (!clean || path.extname(clean)) continue
        expect(clean.endsWith('/'), `${fileRoute(htmlFile)} -> ${href}`).toBe(true)
      }
    }
  })

  it('links to every sitemap page from at least one other page (no orphans)', () => {
    const inbound = new Map<string, Set<string>>()
    for (const htmlFile of listHtmlFiles()) {
      const source = fileRoute(htmlFile)
      for (const href of internalHrefs(readFileSync(htmlFile, 'utf8'))) {
        const target = href.split('#')[0].split('?')[0]
        if (target === source) continue
        if (!inbound.has(target)) inbound.set(target, new Set())
        inbound.get(target)!.add(source)
      }
    }

    const locs = [...readDist('sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
      m[1].replace(SITE_ORIGIN, '')
    )
    for (const route of locs) {
      if (route === '/') continue
      expect(inbound.get(route)?.size ?? 0, `${route} has no inbound links`).toBeGreaterThan(0)
    }
  })
})
