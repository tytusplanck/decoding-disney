import type { APIRoute } from 'astro'
import { buildSitemapXml } from '../lib/sitemap'

export const GET: APIRoute = async () =>
  new Response(await buildSitemapXml(), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
