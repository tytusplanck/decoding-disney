// Registry of indexable pages. The sitemap is built from it, and tests check that it matches
// every built page whose robots meta allows indexing.
import {
  getLatestPostDate,
  getPostModifiedDate,
  getPostPath,
  getPublishedPostsSorted,
} from './posts'
import { PRODUCT, PRODUCT_ROUTE } from './product'
import {
  ABOUT_ROUTE,
  ARTICLES_ROUTE,
  DISCLOSURES_ROUTE,
  HOME_ROUTE,
  NEWSLETTER_ROUTE,
  NEWSLETTER_URL,
  START_ROUTE,
} from './site'
import { getTopicPath, getVisibleTopicsWithPosts } from './topics'

export interface IndexablePage {
  path: string
  lastmod?: Date
}

/** The newsletter page is indexable only once a real signup URL exists. */
export function isNewsletterOpen(): boolean {
  return NEWSLETTER_URL !== null
}

export async function getIndexablePages(): Promise<IndexablePage[]> {
  const posts = await getPublishedPostsSorted()
  const latest = await getLatestPostDate(posts)
  const topics = await getVisibleTopicsWithPosts()

  const pages: IndexablePage[] = [
    { path: HOME_ROUTE, lastmod: latest },
    { path: PRODUCT_ROUTE, lastmod: new Date(`${PRODUCT.strategyReviewedOn}T00:00:00Z`) },
    { path: START_ROUTE },
    { path: ARTICLES_ROUTE, lastmod: latest },
    ...topics
      .filter(({ topic }) => !topic.data.draft)
      .map(({ topic, posts: topicPosts }) => ({
        path: getTopicPath(topic.id),
        lastmod: topicPosts.length ? getPostModifiedDate(topicPosts[0]) : undefined,
      })),
    ...posts.map((post) => ({ path: getPostPath(post.id), lastmod: getPostModifiedDate(post) })),
    { path: ABOUT_ROUTE },
    { path: DISCLOSURES_ROUTE },
  ]

  if (isNewsletterOpen()) {
    pages.push({ path: NEWSLETTER_ROUTE })
  }

  return pages
}
