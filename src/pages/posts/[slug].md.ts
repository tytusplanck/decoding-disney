import type { APIRoute } from 'astro'
import { buildPostMarkdown } from '../../lib/agents'
import { getPostStaticPathEntries, type PostEntry } from '../../lib/posts'

export async function getStaticPaths() {
  return getPostStaticPathEntries()
}

export const GET: APIRoute = async ({ props }) => {
  const { entry } = props as { entry: PostEntry }
  return new Response(await buildPostMarkdown(entry), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
