import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  getDraftSlugs,
  getDraftTopics,
  getPublishedPosts,
  getPublishedSlugs,
} from '../helpers/content'
import { readFileSync as readFile } from 'node:fs'
import { DIST_DIR, fileRoute, findMetaContent, listHtmlFiles, readDist } from '../helpers/dist'
import {
  DEFAULT_OG_IMAGE_HEIGHT,
  DEFAULT_OG_IMAGE_PATH,
  DEFAULT_OG_IMAGE_WIDTH,
  SITE_ORIGIN,
} from '../../src/lib/site'
import { PRODUCT, PRODUCT_SOCIAL_IMAGE } from '../../src/lib/product'

function readPngDimensions(filePath: string): { width: number; height: number } {
  const image = readFileSync(filePath)
  expect(image.subarray(1, 4).toString('ascii')).toBe('PNG')
  return { width: image.readUInt32BE(16), height: image.readUInt32BE(20) }
}

function sitemapEntries(): { loc: string; lastmod?: string }[] {
  return [
    ...readDist('sitemap-0.xml').matchAll(
      /<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g
    ),
  ].map((match) => ({ loc: match[1], lastmod: match[2] }))
}

describe('build artifacts', () => {
  it('generates required pages, feeds and agent files', () => {
    const requiredFiles = [
      'index.html',
      '404.html',
      'about/index.html',
      'articles/index.html',
      'start-here/index.html',
      'newsletter/index.html',
      'disclosures/index.html',
      'park-day-playbook/index.html',
      'park-day-playbook.md',
      'park-day-playbook.json',
      'feed.xml',
      'llms.txt',
      'llms-full.txt',
      'robots.txt',
      'sitemap-index.xml',
      'sitemap-0.xml',
    ]

    for (const file of requiredFiles) {
      expect(existsSync(path.join(DIST_DIR, file)), file).toBe(true)
    }
    // The old product route is now a redirect in vercel.json, not a page.
    expect(existsSync(path.join(DIST_DIR, 'lightning-lane-priority-planner'))).toBe(false)
  })

  it('lists indexable pages in the sitemap with ISO lastmod dates', () => {
    const index = readDist('sitemap-index.xml')
    expect(index).toContain('<sitemapindex')
    expect(index).toContain(`<loc>${SITE_ORIGIN}/sitemap-0.xml</loc>`)

    const entries = sitemapEntries()
    const locs = entries.map((entry) => entry.loc)
    expect(new Set(locs).size).toBe(locs.length)
    expect(locs).toContain(`${SITE_ORIGIN}/park-day-playbook/`)
    expect(locs).not.toContain(`${SITE_ORIGIN}/lightning-lane-priority-planner/`)
    for (const entry of entries) {
      expect(entry.loc.startsWith(`${SITE_ORIGIN}/`)).toBe(true)
      if (entry.lastmod) expect(entry.lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
    expect(entries.find((entry) => entry.loc.endsWith('/park-day-playbook/'))?.lastmod).toBe(
      PRODUCT.strategyReviewedOn
    )
    for (const post of getPublishedPosts()) {
      const entry = entries.find((item) => item.loc === `${SITE_ORIGIN}/posts/${post.slug}/`)
      const modified = (post.data.updatedDate ?? post.data.date) as string
      expect(entry?.lastmod).toBe(new Date(modified).toISOString().slice(0, 10))
    }
  })

  it('lists exactly the pages whose robots meta allows indexing', () => {
    const indexable = listHtmlFiles()
      .filter(
        (file) => findMetaContent(readFile(file, 'utf8'), 'name', 'robots') === 'index, follow'
      )
      .map((file) => `${SITE_ORIGIN}${fileRoute(file)}`)
      .sort()
    const locs = sitemapEntries()
      .map((entry) => entry.loc)
      .sort()
    expect(locs).toEqual(indexable)
  })

  it('ships 1200x630 raster social artwork for the site and product', () => {
    const assets = [
      {
        path: DEFAULT_OG_IMAGE_PATH,
        width: DEFAULT_OG_IMAGE_WIDTH,
        height: DEFAULT_OG_IMAGE_HEIGHT,
      },
      PRODUCT_SOCIAL_IMAGE,
    ]

    for (const asset of assets) {
      expect(asset.path).toMatch(/\.png$/)
      const outputPath = path.join(DIST_DIR, asset.path.replace(/^\//, ''))
      expect(existsSync(outputPath)).toBe(true)
      expect(readPngDimensions(outputPath)).toEqual({
        width: asset.width,
        height: asset.height,
      })
    }
  })

  it('generates an HTML page and a Markdown twin for every published post', () => {
    for (const slug of getPublishedSlugs()) {
      expect(existsSync(path.join(DIST_DIR, 'posts', slug, 'index.html'))).toBe(true)
      expect(existsSync(path.join(DIST_DIR, 'posts', `${slug}.md`))).toBe(true)
    }
  })

  it('includes every published post in RSS, the sitemap and llms.txt', () => {
    const rss = readDist('feed.xml')
    const sitemap = readDist('sitemap-0.xml')
    const llms = readDist('llms.txt')

    expect(rss).toContain('<rss')
    for (const slug of getPublishedSlugs()) {
      const route = `/posts/${slug}/`
      expect(rss).toContain(route)
      expect(sitemap).toContain(route)
      expect(llms).toContain(route)
    }
  })

  it('excludes draft posts and draft topic hubs from every output', () => {
    const outputs = ['feed.xml', 'sitemap-0.xml', 'llms.txt', 'llms-full.txt'].map(readDist)
    for (const slug of getDraftSlugs()) {
      expect(existsSync(path.join(DIST_DIR, 'posts', slug))).toBe(false)
      expect(existsSync(path.join(DIST_DIR, 'posts', `${slug}.md`))).toBe(false)
      for (const output of outputs) expect(output).not.toContain(`/posts/${slug}/`)
    }
    for (const topic of getDraftTopics()) {
      expect(existsSync(path.join(DIST_DIR, 'topics', topic.id))).toBe(false)
      for (const output of outputs) expect(output).not.toContain(`/topics/${topic.id}/`)
    }
  })
})
