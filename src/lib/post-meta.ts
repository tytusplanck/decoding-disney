// Pure post derivations with no runtime dependency on astro:content, so seo.ts and unit tests can
// use them. Public callers import these through posts.ts, the owner module.
import type { CollectionEntry } from 'astro:content'

export type PostEntry = CollectionEntry<'posts'>

export function getPostPath(id: string): string {
  return `/posts/${id}/`
}

export function getPostMarkdownPath(id: string): string {
  return `/posts/${id}.md`
}

/** Last substantive change: the updated date when set, otherwise the publish date. */
export function getPostModifiedDate(post: PostEntry): Date {
  return post.data.updatedDate ?? post.data.date
}

/** Excerpts may be YAML block scalars with a trailing newline; callers always get one clean line. */
export function getPostExcerpt(post: PostEntry): string {
  return post.data.excerpt.trim().replace(/\s+/g, ' ')
}
