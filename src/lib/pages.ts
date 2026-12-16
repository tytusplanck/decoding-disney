// Registry of indexable pages. The sitemap is built from it, and tests check that it matches
// every built page whose robots meta allows indexing.
import {
  getLatestPostDate,
  getPostModifiedDate,
  getPostPath,
  getPublishedPostsSorted,
} from './posts'
import { PRODUCT, PRODUCT_ROUTE } from './product'
import { ABOUT_ROUTE, HOME_ROUTE } from './site'

export interface IndexablePage {
  path: string
  lastmod?: Date
}

export async function getIndexablePages(): Promise<IndexablePage[]> {
  const posts = await getPublishedPostsSorted()
  return [
    { path: HOME_ROUTE, lastmod: await getLatestPostDate(posts) },
    { path: PRODUCT_ROUTE, lastmod: new Date(`${PRODUCT.strategyReviewedOn}T00:00:00Z`) },
    ...posts.map((post) => ({ path: getPostPath(post.id), lastmod: getPostModifiedDate(post) })),
    { path: ABOUT_ROUTE },
  ]
}
