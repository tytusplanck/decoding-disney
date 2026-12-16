// Readers for the built site in dist/, shared by the post-build test suites.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect } from 'vitest'

export const DIST_DIR = path.resolve(process.cwd(), 'dist')

export function readDist(relativePath: string): string {
  return readFileSync(path.join(DIST_DIR, relativePath.replace(/^\//, '')), 'utf8')
}

/** dist file for a route such as /about/ or /posts/x.md. */
export function routeFile(route: string): string {
  const clean = route.replace(/^\//, '')
  if (clean === '' || clean.endsWith('/')) return path.join(DIST_DIR, clean, 'index.html')
  return path.join(DIST_DIR, clean)
}

export function readRoute(route: string): string {
  return readFileSync(routeFile(route), 'utf8')
}

export function routeExists(route: string): boolean {
  return existsSync(routeFile(route))
}

export function listHtmlFiles(dir = DIST_DIR): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...listHtmlFiles(fullPath))
    else if (entry.isFile() && entry.name.endsWith('.html')) files.push(fullPath)
  }
  return files
}

/** Route for a built HTML file: dist/about/index.html -> /about/. */
export function fileRoute(filePath: string): string {
  const relative = path.relative(DIST_DIR, filePath).split(path.sep).join('/')
  if (relative === 'index.html') return '/'
  if (relative.endsWith('/index.html')) return `/${relative.slice(0, -'index.html'.length)}`
  return `/${relative}`
}

export function parseAttributes(tag: string): Map<string, string> {
  const attributes = new Map<string, string>()
  const attrPattern = /([a-zA-Z:-]+)=(["'])([\s\S]*?)\2/g
  let match: RegExpExecArray | null
  while ((match = attrPattern.exec(tag)) !== null) {
    attributes.set(match[1], decodeEntities(match[3]))
  }
  return attributes
}

export function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_m, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
}

export function findTags(html: string, tagName: string): Map<string, string>[] {
  const pattern = new RegExp(`<${tagName}\\b[^>]*>`, 'gi')
  return [...html.matchAll(pattern)].map((match) => parseAttributes(match[0]))
}

export function findMetaContent(
  html: string,
  key: 'name' | 'property',
  value: string
): string | undefined {
  return findTags(html, 'meta')
    .find((attrs) => attrs.get(key) === value)
    ?.get('content')
}

export function findLink(html: string, rel: string, type?: string): string | undefined {
  return findTags(html, 'link')
    .find((attrs) => attrs.get('rel') === rel && (type === undefined || attrs.get('type') === type))
    ?.get('href')
}

export function findCanonicalHref(html: string): string | undefined {
  return findLink(html, 'canonical')
}

export function getTitle(html: string): string | undefined {
  const match = html.match(/<title>([\s\S]*?)<\/title>/i)
  return match ? decodeEntities(match[1]) : undefined
}

/** Every JSON-LD node on the page, with @graph containers flattened. Throws on invalid JSON. */
export function extractJsonLdNodes(html: string): Record<string, unknown>[] {
  const pattern = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  return [...html.matchAll(pattern)].flatMap((match) => {
    const parsed = JSON.parse(match[1]) as Record<string, unknown>
    expect(parsed['@context']).toBe('https://schema.org')
    const nodes = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed]
    return nodes as Record<string, unknown>[]
  })
}

export function findJsonLdNode(html: string, type: string): Record<string, unknown> | undefined {
  return extractJsonLdNodes(html).find((node) => node['@type'] === type)
}

/** Visible text: scripts, styles and tags removed, entities decoded, whitespace collapsed. */
export function visibleText(html: string): string {
  return decodeEntities(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      // Inline elements join their neighbours without a gap; block elements separate text.
      .replace(/<\/?(?:a|em|strong|b|i|code|span|small|time|abbr|sup|sub)\b[^>]*>/gi, '')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim()
}

export function mainHtml(html: string): string {
  return html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? ''
}

export function internalHrefs(html: string): string[] {
  return findTags(html, 'a')
    .map((attrs) => attrs.get('href') ?? '')
    .filter((href) => href.startsWith('/') && !href.startsWith('//'))
}
