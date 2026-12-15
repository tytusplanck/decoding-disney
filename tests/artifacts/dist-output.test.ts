import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { getDraftSlugs, getPublishedSlugs } from '../helpers/content'
import {
  DEFAULT_OG_IMAGE_HEIGHT,
  DEFAULT_OG_IMAGE_PATH,
  DEFAULT_OG_IMAGE_WIDTH,
} from '../../src/lib/site'
import { PRODUCT_SOCIAL_IMAGE } from '../../src/lib/product'

const DIST_DIR = path.resolve(process.cwd(), 'dist')

function readPngDimensions(filePath: string): { width: number; height: number } {
  const image = readFileSync(filePath)
  expect(image.subarray(1, 4).toString('ascii')).toBe('PNG')
  return { width: image.readUInt32BE(16), height: image.readUInt32BE(20) }
}

describe('build artifacts', () => {
  it('creates the dist directory', () => {
    expect(existsSync(DIST_DIR)).toBe(true)
  })

  it('generates required top-level pages and feeds', () => {
    const requiredFiles = [
      'index.html',
      '404.html',
      'about/index.html',
      'feed.xml',
      'llms.txt',
      'sitemap-index.xml',
      'sitemap-0.xml',
      'lightning-lane-priority-planner/index.html',
    ]

    for (const file of requiredFiles) {
      expect(existsSync(path.join(DIST_DIR, file))).toBe(true)
    }
  })

  it('publishes a compact canonical llms.txt retrieval aid', () => {
    const llms = readFileSync(path.join(DIST_DIR, 'llms.txt'), 'utf8')

    expect(llms).toContain('# Decoding Disney')
    expect(llms).toContain('https://decodingdisney.com/about/')
    expect(llms).toContain('https://decodingdisney.com/lightning-lane-priority-planner/')
    expect(llms).toContain('Park Day Playbook')
    expect(llms).toContain('available as a $15 digital download on Etsy')
    expect(llms).toContain(
      'https://www.etsy.com/listing/4639373936/park-day-playbook-walt-disney-world'
    )
    expect(llms).not.toMatch(/coming-soon|not released/)
    expect(llms).not.toMatch(/waitlist|launch list|join the list/i)
    expect(llms).toContain('https://decodingdisney.com/sitemap-index.xml')
    expect(llms).toContain('https://decodingdisney.com/feed.xml')
    expect(llms).not.toMatch(/guarantee|training data|Offer|aggregateRating/i)
  })

  it('includes the public product route in the sitemap', () => {
    const sitemap = readFileSync(path.join(DIST_DIR, 'sitemap-0.xml'), 'utf8')
    expect(sitemap).toContain('/lightning-lane-priority-planner/')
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

  it('generates a static HTML page for every published post slug', () => {
    for (const slug of getPublishedSlugs()) {
      const outputPath = path.join(DIST_DIR, 'posts', slug, 'index.html')
      expect(existsSync(outputPath)).toBe(true)
    }
  })

  it('includes every published post in RSS and sitemap', () => {
    const rss = readFileSync(path.join(DIST_DIR, 'feed.xml'), 'utf8')
    const sitemap = readFileSync(path.join(DIST_DIR, 'sitemap-0.xml'), 'utf8')

    for (const slug of getPublishedSlugs()) {
      const route = `/posts/${slug}`
      expect(rss).toContain(route)
      expect(sitemap).toContain(route)
    }
  })

  it('excludes draft posts from generated routes and feeds', () => {
    const draftSlugs = getDraftSlugs()
    const rss = readFileSync(path.join(DIST_DIR, 'feed.xml'), 'utf8')
    const sitemap = readFileSync(path.join(DIST_DIR, 'sitemap-0.xml'), 'utf8')

    for (const slug of draftSlugs) {
      const route = `/posts/${slug}`
      const outputPath = path.join(DIST_DIR, 'posts', slug, 'index.html')
      expect(existsSync(outputPath)).toBe(false)
      expect(rss).not.toContain(route)
      expect(sitemap).not.toContain(route)
    }
  })
})
