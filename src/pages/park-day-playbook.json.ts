import type { APIRoute } from 'astro'
import { getProductRecord } from '../lib/product'

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(getProductRecord(), null, 2)}\n`, {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
