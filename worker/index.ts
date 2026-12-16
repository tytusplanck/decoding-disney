// Runs in front of post pages only (see run_worker_first in wrangler.jsonc). A request for
// /posts/<slug>/ whose Accept header prefers text/markdown gets the post's Markdown copy
// (/posts/<slug>.md) at the same URL. Everything else passes straight to the static assets.
export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
}

const POST_PAGE = /^\/posts\/([a-z0-9]+(?:-[a-z0-9]+)*)\/$/

/** Quality value the Accept header gives a media type, honoring type/* and wildcards. */
function quality(accept: string, type: string): number {
  let best = 0
  let bestSpecificity = -1
  for (const part of accept.split(',')) {
    const [range, ...params] = part.trim().toLowerCase().split(';')
    const [major, minor] = range.trim().split('/')
    const [wantMajor, wantMinor] = type.split('/')
    const matches =
      (major === wantMajor && (minor === wantMinor || minor === '*')) ||
      (major === '*' && minor === '*')
    if (!matches) continue
    const specificity = major === '*' ? 0 : minor === '*' ? 1 : 2
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='))
    const value = q ? Number(q.slice(2)) : 1
    if (specificity > bestSpecificity) {
      best = Number.isFinite(value) ? value : 0
      bestSpecificity = specificity
    }
  }
  return best
}

export function prefersMarkdown(accept: string | null): boolean {
  if (!accept || !accept.toLowerCase().includes('text/markdown')) return false
  const markdown = quality(accept, 'text/markdown')
  return markdown > 0 && markdown >= quality(accept, 'text/html')
}

function withVary(response: Response): Response {
  const result = new Response(response.body, response)
  result.headers.append('Vary', 'Accept')
  return result
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const match = url.pathname.match(POST_PAGE)
    if (!match || !prefersMarkdown(request.headers.get('Accept'))) {
      return withVary(await env.ASSETS.fetch(request))
    }

    const markdownUrl = new URL(`/posts/${match[1]}.md`, url)
    const markdown = await env.ASSETS.fetch(new Request(markdownUrl, request))
    if (!markdown.ok) return withVary(await env.ASSETS.fetch(request))

    const result = new Response(markdown.body, markdown)
    // Served at the page's own URL, so it must not carry the .md file's noindex.
    result.headers.delete('X-Robots-Tag')
    result.headers.set('Content-Type', 'text/markdown; charset=utf-8')
    result.headers.set('Content-Location', markdownUrl.pathname)
    result.headers.append('Vary', 'Accept')
    return result
  },
}
