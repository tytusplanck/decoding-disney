// Local preview of the production build with vercel.json routing applied.
// Usage: npm run build && npm run serve   (PORT defaults to 4321)
import { createReadStream } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { createBrotliCompress, createGzip } from 'node:zlib'
import { compileRoutes, loadVercelConfig, resolveRequest } from './vercel-routing.ts'

const projectRoot = process.cwd()
const distDir = path.join(projectRoot, 'dist')
const routes = compileRoutes(loadVercelConfig(projectRoot))
const port = Number(process.env.PORT ?? 4321)

const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
}

// Vercel compresses text responses; match it so local Lighthouse runs measure what readers get.
const compressible = /^(?:text\/|application\/(?:json|xml|manifest\+json)|image\/svg)/

// In production Vercel serves its own Analytics and Speed Insights scripts under /_vercel/.
// Locally there is nothing to load, so answer with an empty script instead of a 404 page.
const VERCEL_SCRIPT = /^\/_vercel\/(?:insights|speed-insights)\/script\.js$/

createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost')
  if (VERCEL_SCRIPT.test(url.pathname)) {
    response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' })
    response.end('')
    return
  }
  const result = resolveRequest(routes, distDir, url.pathname, request.headers)

  if (result.location) {
    response.writeHead(result.status, { ...result.headers, Location: result.location })
    response.end()
    return
  }
  if (!result.file) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Not found')
    return
  }
  const type = contentTypes[path.extname(result.file)] ?? 'application/octet-stream'
  const accepts = String(request.headers['accept-encoding'] ?? '')
  const encoding = !compressible.test(type)
    ? undefined
    : /\bbr\b/.test(accepts)
      ? 'br'
      : /\bgzip\b/.test(accepts)
        ? 'gzip'
        : undefined
  const headers = { 'Content-Type': type, ...result.headers, Vary: 'Accept-Encoding' }
  if (!encoding) {
    response.writeHead(result.status, headers)
    createReadStream(result.file).pipe(response)
    return
  }
  response.writeHead(result.status, { ...headers, 'Content-Encoding': encoding })
  createReadStream(result.file)
    .pipe(encoding === 'br' ? createBrotliCompress() : createGzip())
    .pipe(response)
}).listen(port, '127.0.0.1', () => {
  console.log(`Serving dist with vercel.json routing at http://localhost:${port}/`)
})
