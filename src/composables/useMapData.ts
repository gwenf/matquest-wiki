import { useContentStore } from '@/stores/content'
import { POSITION_LABELS } from '@/types/content'
import type { Move } from '@/types/content'
import type { MapLine, MapStation, MapTrack, XY } from '@/types/map'
import { resolveRoute } from '@/utils/mapGraph'
import { pathD, stationWidth, trackPoints, trackWidth } from '@/utils/mapLayout'

export interface DrawnTrack {
  id: string
  d: string
  /** A CSS custom property reference — never a literal color. */
  stroke: string
  width: number
  dashed: boolean
}

export interface DrawnStation {
  id: string
  name: string
  x: number
  y: number
  width: number
  /** Submissions end a route: drawn red, with square corners. */
  terminal: boolean
}

/**
 * Everything about the map that never changes while the app runs: names taken
 * from the library, which line each track belongs to, and the drawn geometry.
 * The map data only references move ids; the words all come from the moves.
 */
export function useMapData() {
  const content = useContentStore()
  const map = content.map
  const stationById = new Map<string, MapStation>(map.stations.map((s) => [s.id, s]))

  const moveOf = (track: MapTrack): Move | undefined => content.findMove(track.move)
  const moveName = (id: string): string => content.findMove(id)?.name ?? id

  function stationName(id: string): string {
    const station = stationById.get(id)
    if (station?.position) return POSITION_LABELS[station.position]
    return moveName(id)
  }

  const lineTracks = new Map<string, MapTrack[]>()
  const lineOfTrack = new Map<string, MapLine>()
  for (const line of map.lines) {
    const steps = resolveRoute(map.tracks, line.start, line.moves) ?? []
    lineTracks.set(line.id, steps)
    for (const step of steps) if (!lineOfTrack.has(step.id)) lineOfTrack.set(step.id, line)
  }

  function stroke(track: MapTrack): string {
    const line = lineOfTrack.get(track.id)
    if (line) return `var(--app-map-line-${line.color})`
    return moveOf(track)?.moveType === 'submission' ? 'var(--app-map-submission)' : 'var(--app-map-rail)'
  }

  const maxAttempts = Math.max(0, ...Object.values(map.stats).map((s) => s.attempts))
  const center = (id: string): XY => {
    const s = stationById.get(id)
    return s ? [s.x, s.y] : [0, 0]
  }

  // Neutral tracks first, so a colored line is never painted over by a rail.
  const drawnTracks: DrawnTrack[] = [...map.tracks]
    .sort((a, b) => Number(lineOfTrack.has(a.id)) - Number(lineOfTrack.has(b.id)))
    .map((track) => {
      const isEscape = moveOf(track)?.moveType === 'escape'
      return {
        id: track.id,
        d: pathD(trackPoints(center(track.from), center(track.to), track.routing)),
        stroke: stroke(track),
        width: trackWidth(map.stats[track.move], maxAttempts, isEscape),
        dashed: isEscape,
      }
    })

  const drawnStations: DrawnStation[] = map.stations.map((s) => {
    const name = stationName(s.id)
    return { id: s.id, name, x: s.x, y: s.y, width: stationWidth(name), terminal: s.zone === 'submissions' }
  })

  const isOnMap = (moveId: string): boolean => map.tracks.some((t) => t.move === moveId)

  return { map, stationById, moveOf, moveName, stationName, lineTracks, lineOfTrack, drawnTracks, drawnStations, isOnMap }
}

export type MapDataApi = ReturnType<typeof useMapData>
