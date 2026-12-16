// Applies vercel.json routing (redirects, headers, rewrites) to the static build, using Vercel's
// own route compiler. Shared by the local preview server and the routing tests.
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { getTransformedRoutes, type Route } from '@vercel/routing-utils'

export type VercelConfig = Parameters<typeof getTransformedRoutes>[0] & {
  framework?: string
  buildCommand?: string
  outputDirectory?: string
}

export interface RouteResult {
  status: number
  /** Redirect target, when status is 3xx. */
  location?: string
  /** Absolute path of the file served, when not a redirect. */
  file?: string
  headers: Record<string, string>
}

export function loadVercelConfig(projectRoot: string): VercelConfig {
  return JSON.parse(readFileSync(path.join(projectRoot, 'vercel.json'), 'utf8')) as VercelConfig
}

export function compileRoutes(config: VercelConfig): Route[] {
  const { routes, error } = getTransformedRoutes(config)
  if (error) throw new Error(`vercel.json: ${error.message}`)
  return routes ?? []
}

function findStaticFile(distDir: string, pathname: string): string | undefined {
  const root = path.resolve(distDir)
  const target = path.resolve(root, `.${decodeURIComponent(pathname)}`)
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) return undefined
  if (existsSync(target) && statSync(target).isFile()) return target
  const index = path.join(target, 'index.html')
  if (existsSync(index) && statSync(index).isFile()) return index
  return undefined
}

function headerValue(headers: Record<string, string | string[] | undefined>, key: string) {
  const value = headers[key.toLowerCase()]
  return Array.isArray(value) ? value.join(', ') : value
}

function matchesConditions(
  route: Extract<Route, { src: string }>,
  requestHeaders: Record<string, string | string[] | undefined>
): boolean {
  const test = (condition: { type: string; key?: string; value?: unknown }) => {
    if (condition.type !== 'header' || !condition.key) return false
    const value = headerValue(requestHeaders, condition.key)
    if (value === undefined) return false
    return typeof condition.value === 'string' ? new RegExp(condition.value).test(value) : true
  }
  const has = (route.has ?? []) as { type: string; key?: string; value?: unknown }[]
  const missing = (route.missing ?? []) as { type: string; key?: string; value?: unknown }[]
  return has.every(test) && !missing.some(test)
}

export function resolveRequest(
  routes: Route[],
  distDir: string,
  pathname: string,
  requestHeaders: Record<string, string | string[] | undefined> = {}
): RouteResult {
  const headers: Record<string, string> = {}
  let current = pathname

  for (const route of routes) {
    if ('handle' in route) {
      if (route.handle === 'filesystem') {
        const file = findStaticFile(distDir, current)
        if (file) return { status: 200, file, headers }
      }
      continue
    }

    const match = new RegExp(route.src, route.caseSensitive ? '' : 'i').exec(current)
    if (!match || !matchesConditions(route, requestHeaders)) continue

    const substitute = (value: string) =>
      value.replace(/\$(\d+|[A-Za-z_]\w*)/g, (_whole, key: string) =>
        /^\d+$/.test(key) ? (match[Number(key)] ?? '') : (match.groups?.[key] ?? '')
      )

    const location = route.headers?.Location ?? route.headers?.location
    if (route.status && route.status >= 300 && route.status < 400 && location) {
      return { status: route.status, location: substitute(location), headers }
    }
    for (const [key, value] of Object.entries(route.headers ?? {})) {
      headers[key] = substitute(value)
    }
    if (route.dest) current = substitute(route.dest).split('?')[0]
    if (!route.continue) break
  }

  const file = findStaticFile(distDir, current)
  if (file) return { status: 200, file, headers }
  return { status: 404, file: findStaticFile(distDir, '/404.html'), headers }
}
