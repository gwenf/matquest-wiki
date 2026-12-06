/**
 * Resolving move ids against the map's tracks. A move can leave more than one
 * station (a kimura from guard, side control and north-south), so a list of
 * move ids only means something together with the station it starts from.
 */
import type { MapTrack } from '@/types/map'

/**
 * Walks `moveIds` from `start`, each step leaving the station the previous one
 * reached. Returns null as soon as a step does not connect.
 */
export function resolveRoute(tracks: MapTrack[], start: string, moveIds: string[]): MapTrack[] | null {
  const steps: MapTrack[] = []
  let at = start
  for (const id of moveIds) {
    const track = tracks.find((t) => t.from === at && t.move === id)
    if (!track) return null
    steps.push(track)
    at = track.to
  }
  return steps
}

export interface LooseRoute {
  steps: MapTrack[]
  /** How many move ids could not be placed on the map at all. */
  dropped: number
}

/**
 * The forgiving version, for routes saved against an older build. A step whose
 * move has left the map is dropped; the walk then picks up from wherever the
 * next surviving move can be found, so the rest of the route still shows.
 */
export function resolveLoose(tracks: MapTrack[], start: string, moveIds: string[]): LooseRoute {
  const steps: MapTrack[] = []
  let dropped = 0
  let at = start
  for (const id of moveIds) {
    const track = tracks.find((t) => t.from === at && t.move === id) ?? tracks.find((t) => t.move === id)
    if (!track) {
      dropped++
      continue
    }
    steps.push(track)
    at = track.to
  }
  return { steps, dropped }
}

export function tracksFrom(tracks: MapTrack[], stationId: string): MapTrack[] {
  return tracks.filter((t) => t.from === stationId)
}

export function tracksInto(tracks: MapTrack[], stationId: string): MapTrack[] {
  return tracks.filter((t) => t.to === stationId)
}

/** Every station a set of tracks touches. */
export function stationsOf(tracks: MapTrack[]): Set<string> {
  const out = new Set<string>()
  for (const t of tracks) {
    out.add(t.from)
    out.add(t.to)
  }
  return out
}
