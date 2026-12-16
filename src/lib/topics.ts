import { getCollection, getEntry, type CollectionEntry } from 'astro:content'
import { getPostsByTopic, type PostEntry } from './posts'

export type TopicEntry = CollectionEntry<'topics'>

export function getTopicPath(id: string): string {
  return `/topics/${id}/`
}

/**
 * Draft hubs are skeletons waiting for Tytus's writing. They render in `npm run dev` so the TODO
 * notes can be seen, and never exist in a production build.
 */
export function isTopicVisible(topic: TopicEntry): boolean {
  return !topic.data.draft || import.meta.env.DEV
}

let visibleTopicsPromise: Promise<TopicEntry[]> | undefined

export async function getVisibleTopics(): Promise<TopicEntry[]> {
  if (!visibleTopicsPromise) {
    visibleTopicsPromise = getCollection('topics').then((topics) =>
      topics.filter(isTopicVisible).sort((a, b) => a.data.order - b.data.order)
    )
  }
  return visibleTopicsPromise
}

export interface TopicWithPosts {
  topic: TopicEntry
  posts: PostEntry[]
}

export async function getVisibleTopicsWithPosts(): Promise<TopicWithPosts[]> {
  const topics = await getVisibleTopics()
  return Promise.all(
    topics.map(async (topic) => ({ topic, posts: await getPostsByTopic(topic.id) }))
  )
}

/** The topic a post belongs to, or undefined when that hub is a draft in this build. */
export async function getPostTopic(post: PostEntry): Promise<TopicEntry | undefined> {
  const topic = await getEntry(post.data.topic)
  return topic && isTopicVisible(topic) ? topic : undefined
}
