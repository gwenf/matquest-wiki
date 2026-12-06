import { computed, ref } from 'vue'
import type { MapTrack } from '@/types/map'
import { stationsOf, tracksFrom, tracksInto } from '@/utils/mapGraph'
import type { MapDataApi } from './useMapData'

export type RouteSource = 'planned' | 'saved' | 'shared' | 'line'

/** A route currently drawn on the map, wherever it came from. */
export interface ShownRoute {
  source: RouteSource
  title: string
  start: string
  steps: MapTrack[]
  /** Steps removed because their move is no longer in the library. */
  dropped: number
  savedId?: string
  lineId?: string
}

export type Selection =
  | { kind: 'none' }
  | { kind: 'station'; id: string }
  | { kind: 'move'; moveId: string }
  | { kind: 'route'; route: ShownRoute }

/** What is selected on the map, and which tracks and stations that lights up. */
export function useMapSelection(data: MapDataApi) {
  const selection = ref<Selection>({ kind: 'none' })

  const selectedTracks = computed<MapTrack[]>(() => {
    const s = selection.value
    if (s.kind === 'station') return [...tracksFrom(data.map.tracks, s.id), ...tracksInto(data.map.tracks, s.id)]
    if (s.kind === 'move') return data.map.tracks.filter((t) => t.move === s.moveId)
    if (s.kind === 'route') return s.route.steps
    return []
  })

  /** Null means nothing is selected and nothing should fade. */
  const highlight = computed<Set<string> | null>(() =>
    selection.value.kind === 'none' ? null : new Set(selectedTracks.value.map((t) => t.id)),
  )

  const highlightStations = computed<Set<string> | null>(() => {
    const s = selection.value
    if (s.kind === 'none') return null
    const stations = stationsOf(selectedTracks.value)
    if (s.kind === 'station') stations.add(s.id)
    if (s.kind === 'route') stations.add(s.route.start)
    return stations
  })

  /**
   * Tracks that must be drawn whatever the filters say: an explicit route or a
   * move the user asked to see. A station's neighbors still obey the filters.
   */
  const forced = computed<Set<string>>(() =>
    selection.value.kind === 'move' || selection.value.kind === 'route'
      ? new Set(selectedTracks.value.map((t) => t.id))
      : new Set<string>(),
  )

  const title = computed<string>(() => {
    const s = selection.value
    if (s.kind === 'station') return data.stationName(s.id)
    if (s.kind === 'move') return data.moveName(s.moveId)
    if (s.kind === 'route') return s.route.title
    return ''
  })

  /** Where to pan when the selection changes: the station, or where a route or move starts. */
  const focus = computed<{ x: number; y: number } | null>(() => {
    const s = selection.value
    const id = s.kind === 'station' ? s.id : s.kind === 'route' ? s.route.start : selectedTracks.value[0]?.from
    const station = id === undefined ? undefined : data.stationById.get(id)
    return station ? { x: station.x, y: station.y } : null
  })

  const activeLineId = computed<string | null>(() =>
    selection.value.kind === 'route' ? (selection.value.route.lineId ?? null) : null,
  )

  function clear(): void {
    selection.value = { kind: 'none' }
  }

  return { selection, highlight, highlightStations, forced, focus, title, activeLineId, clear }
}
