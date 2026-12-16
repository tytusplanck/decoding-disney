import { existsSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  getParsedPosts,
  getParsedTopics,
  getPostSlugs,
  getPublishedPosts,
  getPublishedTopics,
} from '../helpers/content'

function asNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

describe('content invariants', () => {
  it('has at least one post', () => {
    const slugs = getPostSlugs()
    expect(slugs.length).toBeGreaterThan(0)
  })

  it('uses unique slugs', () => {
    const slugs = getPostSlugs()
    const unique = new Set(slugs)
    expect(unique.size).toBe(slugs.length)
  })

  it('requires complete frontmatter and body for each post', () => {
    for (const post of getParsedPosts()) {
      expect(asNonEmptyString(post.data.title)).toBe(true)
      expect(asNonEmptyString(post.data.excerpt)).toBe(true)

      const parsedDate = new Date(post.data.date as string | Date)
      expect(Number.isNaN(parsedDate.getTime())).toBe(false)

      if (post.data.updatedDate !== undefined) {
        const updatedDate = new Date(post.data.updatedDate as string | Date)
        expect(Number.isNaN(updatedDate.getTime())).toBe(false)
        expect(updatedDate.getTime()).toBeGreaterThanOrEqual(parsedDate.getTime())
      }

      if (post.data.draft !== undefined) {
        expect(typeof post.data.draft).toBe('boolean')
      }

      expect(typeof post.data.author).toBe('object')
      expect(post.data.author).not.toBeNull()
      expect(asNonEmptyString((post.data.author as { name?: unknown }).name)).toBe(true)

      if (post.data.keywords !== undefined) {
        expect(Array.isArray(post.data.keywords)).toBe(true)
      }

      if (post.data.ogImage !== undefined) {
        expect(typeof post.data.ogImage).toBe('object')
      }

      expect(post.body.trim().length).toBeGreaterThan(0)
    }
  })

  it('requires a real cover file and meaningful alt text only when a cover is declared', () => {
    for (const post of getParsedPosts()) {
      const hasCover = asNonEmptyString(post.data.coverImage)

      if (!hasCover) {
        expect(post.data.coverImageAlt).toBeUndefined()
        expect(post.coverImagePath).toBeNull()
        continue
      }

      expect(asNonEmptyString(post.data.coverImageAlt)).toBe(true)
      expect(post.data.coverImageAlt).not.toMatch(/^cover image for\b/i)
      expect(post.coverImagePath).not.toBeNull()
      expect(existsSync(post.coverImagePath!)).toBe(true)
      expect(statSync(post.coverImagePath!).isFile()).toBe(true)
      expect(statSync(post.coverImagePath!).size).toBeGreaterThan(0)
    }
  })

  it('assigns every post to an existing topic, and every published post to a published topic', () => {
    const topicIds = new Set(getParsedTopics().map((topic) => topic.id))
    const publishedTopicIds = new Set(getPublishedTopics().map((topic) => topic.id))

    for (const post of getParsedPosts()) {
      expect(typeof post.data.topic, post.slug).toBe('string')
      expect(topicIds.has(post.data.topic as string), post.slug).toBe(true)
    }
    for (const post of getPublishedPosts()) {
      expect(publishedTopicIds.has(post.data.topic as string), post.slug).toBe(true)
    }
  })

  it('keeps takeaways short, plain and optional', () => {
    for (const post of getParsedPosts()) {
      if (post.data.takeaways === undefined) continue
      expect(Array.isArray(post.data.takeaways), post.slug).toBe(true)
      const takeaways = post.data.takeaways as unknown[]
      expect(takeaways.length).toBeGreaterThanOrEqual(1)
      expect(takeaways.length).toBeLessThanOrEqual(5)
      for (const item of takeaways) {
        expect(asNonEmptyString(item), post.slug).toBe(true)
        // Takeaways are plain sentences: no Markdown links or emphasis to render.
        expect(item as string, post.slug).not.toMatch(/\]\(|\*\*|^#/)
      }
    }
  })

  it('accepts only known Playbook card placements', () => {
    for (const post of getParsedPosts()) {
      if (post.data.playbook === undefined) continue
      expect(['inline', 'end', 'none'], post.slug).toContain(post.data.playbook)
    }
  })

  it('gives every topic hub the fields its page needs', () => {
    const topics = getParsedTopics()
    expect(topics.length).toBeGreaterThan(0)
    const orders = new Set<unknown>()
    for (const topic of topics) {
      expect(topic.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      expect(asNonEmptyString(topic.data.title), topic.id).toBe(true)
      expect(asNonEmptyString(topic.data.shortTitle), topic.id).toBe(true)
      expect(asNonEmptyString(topic.data.description), topic.id).toBe(true)
      expect(Number.isInteger(topic.data.order), topic.id).toBe(true)
      expect(orders.has(topic.data.order), `duplicate order in ${topic.id}`).toBe(false)
      orders.add(topic.data.order)
    }
  })
})
