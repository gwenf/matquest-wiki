/**
 * Shared route links: /tabs/map?start=<station>&route=<move,move>&name=<name>
 *
 * Everything arriving through a link is untrusted. Parsing never throws, never
 * returns anything that is not on the map, and bounds both the route and the
 * name. The name is only ever rendered as text.
 */
import type { MapTrack, RouteRef } from '@/types/map'
import { resolveRoute } from './mapGraph'

export const MAX_ROUTE_MOVES = 30
export const MAX_ROUTE_NAME = 40
export const DEFAULT_ROUTE_NAME = 'Shared route'

export type ParsedRouteLink =
  /** No route params at all: an ordinary visit to the map. */
  | { status: 'absent' }
  /** Route params were present but do not describe a route on this map. */
  | { status: 'broken' }
  | { status: 'ok'; name: string; start: string; steps: MapTrack[] }

/** Control characters, line separators and bidi overrides: none belong in a name. */
function isUnsafe(cp: number): boolean {
  return (
    cp < 0x20 ||
    (cp >= 0x7f && cp <= 0x9f) ||
    cp === 0x200e ||
    cp === 0x200f ||
    (cp >= 0x2028 && cp <= 0x202e) ||
    (cp >= 0x2066 && cp <= 0x2069)
  )
}

/** Trims a name to something safe to store and show: one line, 40 characters. */
export function cleanRouteName(raw: string): string {
  const oneLine = Array.from(raw, (ch) => (isUnsafe(ch.codePointAt(0) ?? 0) ? ' ' : ch)).join('')
  const collapsed = oneLine.replace(/\s+/g, ' ').trim()
  // Slice by code point so an emoji at the boundary is not cut in half.
  return Array.from(collapsed).slice(0, MAX_ROUTE_NAME).join('').trim()
}

export function buildRouteQuery(route: RouteRef): string {
  const params = new URLSearchParams()
  params.set('start', route.start)
  params.set('route', route.moves.slice(0, MAX_ROUTE_MOVES).join(','))
  const name = cleanRouteName(route.name)
  if (name) params.set('name', name)
  // Commas are legal in a query and keep the link readable.
  return params.toString().replace(/%2C/g, ',')
}

/** @param base where the app is served, ending in a slash — e.g. `https://host/matquest-wiki/` */
export function buildRouteLink(base: string, route: RouteRef): string {
  return `${base.endsWith('/') ? base : `${base}/`}tabs/map?${buildRouteQuery(route)}`
}

/** A router query value can be a string, an array of them, null, or missing. */
function first(value: unknown): string | null {
  const v: unknown = Array.isArray(value) ? value[0] : value
  return typeof v === 'string' ? v : null
}

/**
 * @param query  the decoded query, as vue-router or URLSearchParams hands it over
 * @param tracks every track on the map — deliberately not the filtered set, so
 *               a shared route shows whole whatever the viewer's filters are
 */
export function parseRouteLink(query: Record<string, unknown>, tracks: MapTrack[]): ParsedRouteLink {
  const start = first(query['start'])
  const route = first(query['route'])
  if (start === null && route === null) return { status: 'absent' }
  if (!start || !route) return { status: 'broken' }
  if (!tracks.some((t) => t.from === start)) return { status: 'broken' }

  const onMap = new Set(tracks.map((t) => t.move))
  const moves = route
    .split(',')
    .map((id) => id.trim())
    .filter((id) => onMap.has(id))
    .slice(0, MAX_ROUTE_MOVES)
  if (moves.length === 0) return { status: 'broken' }

  const steps = resolveRoute(tracks, start, moves)
  if (!steps) return { status: 'broken' }

  const name = cleanRouteName(first(query['name']) ?? '') || DEFAULT_ROUTE_NAME
  return { status: 'ok', name, start, steps }
}
