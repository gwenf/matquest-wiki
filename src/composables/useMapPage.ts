import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { LocationQuery } from 'vue-router'
import { toastController } from '@ionic/vue'
import { useMapData } from '@/composables/useMapData'
import { useMapSelection } from '@/composables/useMapSelection'
import { useRouteBuilder } from '@/composables/useRouteBuilder'
import type { ShownRoute } from '@/composables/useMapSelection'
import { useRouteShare } from '@/composables/useRouteShare'
import { useMapRoutesStore } from '@/stores/mapRoutes'
import type { SavedRoute } from '@/stores/mapRoutes'
import type { MapTrack } from '@/types/map'
import { DEFAULT_MAP_FILTERS, moveVisible } from '@/utils/mapFilter'
import type { MapFilters } from '@/utils/mapFilter'
import { resolveLoose } from '@/utils/mapGraph'
import { findRoute } from '@/utils/route'
import { parseRouteLink } from '@/utils/routeLink'

/**
 * The Map tab's state and actions: filters, what is selected, which sheet is
 * open, and the two untrusted ways in through the URL. MapView is the template.
 */
export function useMapPage() {
  const route = useRoute()
  const router = useRouter()
  const data = useMapData()
  const sel = useMapSelection(data)
  const { selection, forced, title, activeLineId, clear } = sel
  const routes = useMapRoutesStore()
  const { canShare, share } = useRouteShare()

  const filters = ref<MapFilters>({ ...DEFAULT_MAP_FILTERS })
  const sheetOpen = ref(false)
  const plannerOpen = ref(false)

  const passing = computed(() =>
    data.map.tracks.filter((t) => {
      const move = data.moveOf(t)
      return move !== undefined && moveVisible(move, filters.value)
    }),
  )
  const passingIds = computed(() => new Set(passing.value.map((t) => t.id)))
  /** Filtered tracks, plus anything an explicit route, a move or the route being built needs drawn. */
  const visible = computed(() => new Set([...passingIds.value, ...forced.value, ...builder.routeIds.value]))
  const hidden = computed(() => new Set([...forced.value].filter((id) => !passingIds.value.has(id))))
  const shown = computed(() => (selection.value.kind === 'route' ? selection.value.route : null))

  async function toast(message: string): Promise<void> {
    const t = await toastController.create({ message, duration: 2400, position: 'bottom' })
    await t.present()
  }

  /** A saved route may name moves that have since left the library; those steps are dropped, not fatal. */
  function showSaved(saved: SavedRoute): void {
    const { steps, dropped } = resolveLoose(data.map.tracks, saved.start, saved.moveIds)
    showRoute({ source: 'saved', title: saved.name, start: saved.start, steps, dropped, savedId: saved.id })
  }

  const builder = useRouteBuilder(data, {
    allowed: (t) => passingIds.value.has(t.id), toast, onSaved: showSaved, share,
  })
  // While building, the map shows the builder's highlights instead of the selection's.
  const highlight = computed(() => (builder.active.value ? builder.highlight.value : sel.highlight.value))
  const highlightStations = computed(() => (builder.active.value ? builder.highlightStations.value : sel.highlightStations.value))
  const focus = computed(() => (builder.active.value ? builder.focus.value : sel.focus.value))

  /** Opens the builder: empty, from a station, or on an existing route. */
  function build(start: string | null = null, moveIds: string[] = [], editingId: string | null = null): void {
    clear()
    sheetOpen.value = false
    plannerOpen.value = false
    builder.begin(start, moveIds, editingId)
  }

  function editShown(): void {
    const r = shown.value
    if (r) build(r.start, r.steps.map((t) => t.move), r.savedId ?? null)
  }

  function showRoute(r: ShownRoute): void {
    selection.value = { kind: 'route', route: r }
    plannerOpen.value = false
    sheetOpen.value = true
  }

  function selectStation(id: string): void {
    if (builder.active.value) return builder.tap(id)
    selection.value = { kind: 'station', id }
    sheetOpen.value = true
  }

  function reset(): void {
    if (builder.active.value) return
    clear()
    sheetOpen.value = false
  }

  function toggleLine(id: string): void {
    const line = data.map.lines.find((l) => l.id === id)
    if (!line || activeLineId.value === id) return reset()
    showRoute({ source: 'line', title: line.name, start: line.start, steps: data.lineTracks.get(id) ?? [], dropped: 0, lineId: id })
  }

  function showPlanned(start: string, finish: string, steps: MapTrack[]): void {
    showRoute({ source: 'planned', title: `${data.stationName(start)} to ${data.stationName(finish)}`, start, steps, dropped: 0 })
  }

  async function saveShown(name: string): Promise<void> {
    const r = shown.value
    if (!r) return
    const saved = await routes.create(name, r.start, r.steps.map((t) => t.move))
    selection.value = { kind: 'route', route: { ...r, source: 'saved', title: saved.name, savedId: saved.id } }
    await toast('Saved to my routes')
  }

  function shareShown(): void {
    const r = shown.value
    if (r) void share({ name: r.title, start: r.start, moves: r.steps.map((t) => t.move) })
  }

  async function openMove(id: string): Promise<void> {
    sheetOpen.value = false
    plannerOpen.value = false
    await router.push(`/tabs/map/move/${id}`)
  }

  function details(): void {
    if (selection.value.kind === 'move') void openMove(selection.value.moveId)
    else sheetOpen.value = true
  }

  /**
   * Both query forms are untrusted. A shared route is parsed and checked against
   * the map; ?move= from "See it on the map" is ignored unless it is on the map.
   * Either way the query is then dropped, so coming back to the tab is a clean visit.
   */
  function consume(query: LocationQuery): void {
    if (Object.keys(query).length === 0) return
    const link = parseRouteLink(query, data.map.tracks)
    const moveId = typeof query['move'] === 'string' ? query['move'] : null
    if (builder.active.value && (link.status !== 'absent' || moveId)) {
      void toast('Finish or exit the route you are building to open that link.')
    } else if (link.status === 'ok') {
      showRoute({ source: 'shared', title: link.name, start: link.start, steps: link.steps, dropped: 0 })
    } else if (link.status === 'broken') {
      void toast('That shared link is broken, so there is no route to show.')
    } else if (moveId && data.isOnMap(moveId)) {
      selection.value = { kind: 'move', moveId }
      sheetOpen.value = false
    }
    void router.replace({ path: '/tabs/map' })
  }

  watch(() => (route.name === 'map' ? route.query : null), (query) => { if (query) consume(query) }, { immediate: true })

  const find = (a: string, b: string): MapTrack[] | null =>
    findRoute(data.map.tracks, a, b, (t) => passingIds.value.has(t.id))

  return {
    data, selection, highlight, highlightStations, focus, title, activeLineId, canShare,
    filters, sheetOpen, plannerOpen, passing, visible, hidden, shown, find,
    selectStation, reset, toggleLine, showPlanned, showSaved, saveShown, shareShown, openMove, details,
    builder, build, editShown,
  }
}
