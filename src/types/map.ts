/**
 * The transit map: positions are stations, moves are track between them, and
 * game styles are colored lines. Generated into src/data/map.json by
 * scripts/build-map.mjs, which validates everything declared here.
 */
import type { MapLineColor, MapZone, Position } from './content'

export type XY = [number, number]

export interface MapStation {
  /** A position value, or — in the submissions zone — the submission's move id. */
  id: string
  zone: MapZone
  position?: Position
  x: number
  y: number
}

/** `auto` splits the diagonal evenly; `dv` runs diagonal then straight; `vd` the reverse. */
export type TrackMode = 'auto' | 'dv' | 'vd'

export interface TrackRouting {
  mode: TrackMode
  /** Offset from the start station's center. */
  a: XY
  /** Offset from the end station's center. */
  b: XY
}

export interface MapTrack {
  /** `${from}>${move}` — a move may leave several stations, but each only once. */
  id: string
  move: string
  from: string
  to: string
  routing: TrackRouting
}

export interface MapLine {
  id: string
  name: string
  color: MapLineColor
  start: string
  moves: string[]
}

export interface MapStats {
  attempts: number
  successes: number
}

export interface MapBand {
  zone: MapZone
  y0: number
  y1: number
}

/** A route is a start station plus move ids, resolved one step at a time. */
export interface RouteRef {
  name: string
  start: string
  moves: string[]
}

export interface MapData {
  width: number
  height: number
  bands: MapBand[]
  stations: MapStation[]
  tracks: MapTrack[]
  lines: MapLine[]
  stats: Record<string, MapStats>
  exampleRoute: RouteRef | null
}
