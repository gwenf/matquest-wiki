import type { MapSources } from './build-map.mjs'

export interface MapDrafts {
  stations?: unknown[]
  tracks?: unknown[]
  lines?: unknown[]
  layout?: Record<string, unknown>
}
export function loadMapDrafts(dir: string): Required<MapDrafts>
export function mergeMapDrafts(
  src: MapSources,
  drafts: MapDrafts,
): { src: Required<MapSources>; unplaced: string[]; counts: { stations: number; tracks: number; lines: number } }
