import { getCollection } from 'astro:content'
import { getPostModifiedDate, type PostEntry } from './post-meta'

export {
  getPostExcerpt,
  getPostMarkdownPath,
  getPostModifiedDate,
  getPostPath,
  type PostEntry,
} from './post-meta'

export interface PostStaticPathEntry {
  params: { slug: string }
  props: { entry: PostEntry }
}

function sortByDateDesc(a: PostEntry, b: PostEntry): number {
  return b.data.date.getTime() - a.data.date.getTime()
}

let publishedPostsSortedPromise: Promise<PostEntry[]> | undefined

export async function getPublishedPostsSorted(): Promise<PostEntry[]> {
  if (!publishedPostsSortedPromise) {
    publishedPostsSortedPromise = getCollection('posts').then((posts) =>
      posts.filter((post) => !post.data.draft).sort(sortByDateDesc)
    )
  }

  return publishedPostsSortedPromise
}

export async function getPostStaticPathEntries(): Promise<PostStaticPathEntry[]> {
  const posts = await getPublishedPostsSorted()
  return posts.map((entry) => ({ params: { slug: entry.id }, props: { entry } }))
}

export async function getPostBySlug(slug: string): Promise<PostEntry | undefined> {
  const posts = await getPublishedPostsSorted()
  return posts.find((post) => post.id === slug)
}

export async function getLatestPostDate(posts?: PostEntry[]): Promise<Date | undefined> {
  const list = posts ?? (await getPublishedPostsSorted())
  return list
    .map(getPostModifiedDate)
    .sort((a, b) => b.getTime() - a.getTime())
    .at(0)
}
