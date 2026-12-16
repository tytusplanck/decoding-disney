import type { APIRoute } from 'astro'
import { buildSitemapIndexXml } from '../lib/sitemap'

export const GET: APIRoute = async () =>
  new Response(await buildSitemapIndexXml(), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
