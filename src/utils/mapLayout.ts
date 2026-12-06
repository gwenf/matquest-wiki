/**
 * Track geometry for the transit map. Every track runs horizontal, vertical or
 * at 45 degrees, with rounded corners — the look of a subway diagram.
 */
import type { MapStats, TrackRouting, XY } from '@/types/map'

export const CORNER_RADIUS = 16
export const DEFAULT_TRACK_WIDTH = 5
export const ESCAPE_TRACK_WIDTH = 3
const MIN_TRACK_WIDTH = 3
const MAX_TRACK_WIDTH = 11

/** The corner points of a track from one station center to another. */
export function trackPoints(from: XY, to: XY, routing: TrackRouting): XY[] {
  const ax = from[0] + routing.a[0]
  const ay = from[1] + routing.a[1]
  const bx = to[0] + routing.b[0]
  const by = to[1] + routing.b[1]
  const dx = bx - ax
  const dy = by - ay
  const adx = Math.abs(dx)
  const ady = Math.abs(dy)
  const sx = Math.sign(dx)
  const sy = Math.sign(dy)
  const diag = Math.min(adx, ady)

  let points: XY[]
  if (routing.mode === 'dv') {
    // Diagonal first, then straight along whichever axis has distance left.
    points = [[ax, ay], [ax + sx * diag, ay + sy * diag], [bx, by]]
  } else if (routing.mode === 'vd') {
    // Straight first, then the diagonal into the station.
    points = ady >= adx
      ? [[ax, ay], [ax, by - sy * adx], [bx, by]]
      : [[ax, ay], [bx - sx * ady, ay], [bx, by]]
  } else if (ady >= adx) {
    const v = (ady - adx) / 2
    points = [[ax, ay], [ax, ay + sy * v], [bx, by - sy * v], [bx, by]]
  } else {
    const h = (adx - ady) / 2
    points = [[ax, ay], [ax + sx * h, ay], [bx - sx * h, by], [bx, by]]
  }
  return dedupe(points)
}

/** Drops repeated points and points that sit on a straight run between their neighbors. */
function dedupe(points: XY[]): XY[] {
  const distinct = points.filter((p, i) => {
    const prev = points[i - 1]
    return !prev || prev[0] !== p[0] || prev[1] !== p[1]
  })
  return distinct.filter((p, i) => {
    const prev = distinct[i - 1]
    const next = distinct[i + 1]
    if (!prev || !next) return true
    return (p[0] - prev[0]) * (next[1] - p[1]) !== (p[1] - prev[1]) * (next[0] - p[0])
  })
}

const n = (v: number): string => String(Math.round(v * 100) / 100)

/** An SVG path through `points`, each interior corner rounded by `radius`. */
export function pathD(points: XY[], radius = CORNER_RADIUS): string {
  const first = points[0]
  const last = points[points.length - 1]
  if (!first || !last) return ''
  let d = `M${n(first[0])},${n(first[1])}`
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1]
    const corner = points[i]
    const next = points[i + 1]
    if (!prev || !corner || !next) continue
    const l1 = Math.hypot(corner[0] - prev[0], corner[1] - prev[1])
    const l2 = Math.hypot(next[0] - corner[0], next[1] - corner[1])
    const r = Math.min(radius, l1 / 2, l2 / 2)
    if (r < 1) {
      d += ` L${n(corner[0])},${n(corner[1])}`
      continue
    }
    const inX = corner[0] - ((corner[0] - prev[0]) / l1) * r
    const inY = corner[1] - ((corner[1] - prev[1]) / l1) * r
    const outX = corner[0] + ((next[0] - corner[0]) / l2) * r
    const outY = corner[1] + ((next[1] - corner[1]) / l2) * r
    d += ` L${n(inX)},${n(inY)} Q${n(corner[0])},${n(corner[1])} ${n(outX)},${n(outY)}`
  }
  if (points.length > 1) d += ` L${n(last[0])},${n(last[1])}`
  return d
}

/**
 * Stroke width for a track. Escapes are always thin. With stats, width grows
 * with attempts relative to the busiest move; without, every track is default.
 */
export function trackWidth(stats: MapStats | undefined, maxAttempts: number, isEscape: boolean): number {
  if (isEscape) return ESCAPE_TRACK_WIDTH
  if (!stats || maxAttempts <= 0) return DEFAULT_TRACK_WIDTH
  const share = Math.min(1, stats.attempts / maxAttempts)
  return MIN_TRACK_WIDTH + (MAX_TRACK_WIDTH - MIN_TRACK_WIDTH) * share
}

/** Share of attempts that succeeded, or null when there is nothing to divide. */
export function successRate(stats: MapStats | undefined): number | null {
  return stats && stats.attempts > 0 ? stats.successes / stats.attempts : null
}

export const STATION_HEIGHT = 32

/** Pill width for a station label, in map units. */
export function stationWidth(name: string): number {
  return Math.round(name.length * 8.6 + 28)
}
