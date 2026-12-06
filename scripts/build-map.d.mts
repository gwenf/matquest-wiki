export interface MapSources {
  stations?: unknown[]
  tracks?: unknown[]
  lines?: unknown[]
  layout?: Record<string, unknown>
  stats?: Record<string, unknown>
  exampleRoute?: unknown
}
export interface MapTaxonomy {
  position: readonly string[]
  zone: readonly string[]
  lineColor: readonly string[]
}
export function trackKey(from: string, move: string): string
export function loadMapSources(dir: string): Required<MapSources>
export function validateMap(
  src: MapSources,
  moves: ReadonlyArray<{ id: string; moveType: string }>,
  T: MapTaxonomy,
): { errors: string[]; map: unknown }
