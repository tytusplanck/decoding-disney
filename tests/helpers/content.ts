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
  topic?: unknown
  takeaways?: unknown
  playbook?: unknown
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

export interface ParsedTopic {
  id: string
  body: string
  data: {
    title?: unknown
    shortTitle?: unknown
    description?: unknown
    order?: unknown
    draft?: unknown
    playbook?: unknown
    todo?: unknown
  }
}

const TOPICS_DIR = path.resolve(process.cwd(), 'src/content/topics')

export function getParsedTopics(): ParsedTopic[] {
  return readdirSync(TOPICS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => {
      const parsed = matter(readFileSync(path.join(TOPICS_DIR, entry.name), 'utf8'))
      return {
        id: entry.name.replace(/\.md$/, ''),
        body: parsed.content,
        data: parsed.data as ParsedTopic['data'],
      }
    })
    .sort((a, b) => a.id.localeCompare(b.id))
}

/** Topics that exist in a production build. */
export function getPublishedTopics(): ParsedTopic[] {
  return getParsedTopics().filter((topic) => topic.data.draft !== true)
}

export function getDraftTopics(): ParsedTopic[] {
  return getParsedTopics().filter((topic) => topic.data.draft === true)
}
