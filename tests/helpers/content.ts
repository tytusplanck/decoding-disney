import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'

interface PostData {
  title?: unknown
  excerpt?: unknown
  date?: unknown
  updatedDate?: unknown
  draft?: unknown
  author?: unknown
  coverImage?: unknown
  coverImageAlt?: unknown
  keywords?: unknown
  ogImage?: unknown
}

export interface ParsedPost {
  slug: string
  filePath: string
  coverImagePath: string | null
  body: string
  data: PostData
}

const POSTS_DIR = path.resolve(process.cwd(), 'src/content/posts')

export function getPostSlugs(): string[] {
  if (!existsSync(POSTS_DIR)) {
    throw new Error(`Posts directory not found: ${POSTS_DIR}`)
  }

  return readdirSync(POSTS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
}

function resolveCoverImagePath(postDir: string, coverImage: unknown): string | null {
  if (typeof coverImage !== 'string' || coverImage.trim().length === 0) {
    return null
  }

  return path.resolve(postDir, coverImage)
}

export function getParsedPosts(): ParsedPost[] {
  return getPostSlugs().map((slug) => {
    const postDir = path.join(POSTS_DIR, slug)
    const filePath = path.join(postDir, 'index.md')
    const source = readFileSync(filePath, 'utf8')
    const parsed = matter(source)
    const data = parsed.data as PostData

    return {
      slug,
      filePath,
      coverImagePath: resolveCoverImagePath(postDir, data.coverImage),
      body: parsed.content,
      data,
    }
  })
}

export function getDraftSlugs(): string[] {
  return getParsedPosts()
    .filter((post) => post.data.draft === true)
    .map((post) => post.slug)
    .sort()
}

export function getPublishedPosts(): ParsedPost[] {
  return getParsedPosts().filter((post) => post.data.draft !== true)
}

export function getPublishedSlugs(): string[] {
  return getPublishedPosts()
    .map((post) => post.slug)
    .sort()
}
