import type { APIRoute } from 'astro'
import { buildProductMarkdown } from '../lib/agents'

export const GET: APIRoute = () =>
  new Response(buildProductMarkdown(), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
