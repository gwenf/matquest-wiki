import { computed, ref, watch } from 'vue'
import { alertController, toastController } from '@ionic/vue'
import { DIFFICULTY_LABELS, MOVE_TYPE_LABELS } from '@/types/content'
import { useMapRoutesStore } from '@/stores/mapRoutes'
import type { SavedRoute } from '@/stores/mapRoutes'
import type { MapTrack, RouteRef } from '@/types/map'
import * as rb from '@/utils/routeBuilder'
import { MAX_ROUTE_NAME } from '@/utils/routeLink'
import type { MapDataApi } from './useMapData'

export interface MoveChoice { track: MapTrack; name: string; to: string; meta: string }
export interface RouteStop { id: string; name: string; hidden: boolean }
export type StationMark = 'end' | 'reachable'

interface Deps {
  allowed: (track: MapTrack) => boolean
  toast: (message: string) => Promise<void>
  onSaved: (route: SavedRoute) => void
  share: (route: RouteRef) => Promise<void>
}

/** Wires the pure builder in utils/routeBuilder.ts to the map, the draft in the store, and the prompts. */
export function useRouteBuilder(data: MapDataApi, deps: Deps) {
  const routes = useMapRoutesStore()
  const tracks = data.map.tracks
  const builder = ref<rb.Builder>(rb.emptyBuilder())
  const movesOpen = ref(false)
  /** When set, the move list shows only the moves into this station. */
  const pickFor = ref<string | null>(null)

  const active = computed(() => routes.draft !== null)
  const state = computed(() => builder.value.state)
  const steps = computed(() => rb.stepsOf(state.value, tracks))
  const end = computed(() => rb.endOf(state.value, tracks))
  const finished = computed(() => rb.isFinished(state.value, tracks))
  const choices = computed(() => rb.choicesFrom(state.value, tracks, deps.allowed))
  const hidden = computed(() => rb.hiddenSteps(state.value, tracks, deps.allowed))
  const routeIds = computed(() => steps.value.map((t) => t.id))
  const editing = computed(() => routes.find(routes.draft?.editingId ?? ''))

  const stops = computed<RouteStop[]>(() =>
    rb.stopsOf(state.value, tracks).map((id, i) => ({
      id, name: data.stationName(id), hidden: i > 0 && hidden.value.has(steps.value[i - 1]?.id ?? ''),
    })),
  )
  const marks = computed(() => {
    const out = new Map<string, StationMark>([...choices.value.keys()].map((id) => [id, 'reachable']))
    if (end.value) out.set(end.value, 'end')
    return out
  })
  /** Null before a start is chosen: nothing dims until there is a route to dim around. */
  const highlight = computed<Set<string> | null>(() =>
    state.value.start === null ? null : new Set([...routeIds.value, ...[...choices.value.values()].flat().map((t) => t.id)]),
  )
  const highlightStations = computed<Set<string> | null>(() =>
    state.value.start === null ? null : new Set([...stops.value.map((s) => s.id), ...choices.value.keys()]),
  )
  const focus = computed(() => {
    const s = end.value ? data.stationById.get(end.value) : undefined
    return s ? { x: s.x, y: s.y } : null
  })
  const rows = computed<MoveChoice[]>(() =>
    [...choices.value.values()].flat().filter((t) => pickFor.value === null || t.to === pickFor.value).map((track) => {
      const move = data.moveOf(track)
      const meta = move ? `${MOVE_TYPE_LABELS[move.moveType]} · ${DIFFICULTY_LABELS[move.difficulty]}` : ''
      return { track, name: data.moveName(track.move), to: data.stationName(track.to), meta }
    }),
  )

  function apply(next: rb.Builder): boolean {
    if (next === builder.value) return false
    builder.value = next
    void routes.setDraft({ ...next.state, editingId: routes.draft?.editingId ?? null })
    return true
  }

  // A draft saved by an earlier session reopens the builder where it left off.
  watch(() => routes.hydrated, (ready) => {
    if (ready && routes.draft) builder.value = rb.builderFrom(tracks, routes.draft.start, routes.draft.moveIds)
  }, { immediate: true })

  function begin(start: string | null = null, moveIds: string[] = [], editingId: string | null = null): void {
    builder.value = rb.builderFrom(tracks, start, moveIds)
    movesOpen.value = false
    void routes.setDraft({ ...builder.value.state, editingId })
  }

  function add(moveIds: string[]): void {
    movesOpen.value = false
    if (apply(rb.addPath(builder.value, tracks, moveIds)) && finished.value) void promptSave()
  }

  function showMoves(station: string | null = null): void {
    pickFor.value = station
    movesOpen.value = true
  }

  async function confirmPath(path: MapTrack[]): Promise<void> {
    const via = path.slice(0, -1).map((t) => data.stationName(t.to))
    const alert = await alertController.create({
      header: `Add ${path.length} moves?`,
      message: `${data.stationName(path[path.length - 1]?.to ?? '')} is ${path.length} moves away, via ${via.join(' and ')}.`,
      buttons: [{ text: 'Cancel', role: 'cancel' }, { text: `Add ${path.length} moves`, handler: () => add(path.map((t) => t.move)) }],
    })
    await alert.present()
  }

  function tap(id: string): void {
    if (state.value.start === null) {
      if (!apply(rb.setStart(builder.value, tracks, id))) void deps.toast('A route cannot start at a submission.')
      return
    }
    if (id === end.value) return finished.value ? void promptSave() : showMoves()
    if (finished.value) return void deps.toast('This route is finished. Undo to keep going.')
    const direct = choices.value.get(id)
    if (direct?.length === 1 && direct[0]) return add([direct[0].move])
    if (direct) return showMoves(id)
    const path = rb.pathTo(state.value, tracks, id, deps.allowed)
    if (path) void confirmPath(path)
    else void deps.toast(`No way to reach ${data.stationName(id)} from here with the current filters.`)
  }

  const undo = (): void => void apply(rb.undo(builder.value))
  const clearAll = (): void => void apply(rb.clear(builder.value))

  async function cut(stop: number): Promise<void> {
    if (!apply(rb.truncate(builder.value, stop))) return
    const t = await toastController.create({
      message: `Route cut back to ${stops.value[stop]?.name ?? 'the start'}`, duration: 4000, position: 'top',
      buttons: [{ text: 'Undo', handler: undo }],
    })
    await t.present()
  }

  function close(): void {
    builder.value = rb.emptyBuilder()
    movesOpen.value = false
    void routes.setDraft(null)
  }

  async function exit(): Promise<void> {
    if (state.value.moveIds.length === 0) return close()
    const alert = await alertController.create({
      header: 'Discard this route?',
      message: 'The route you are building has not been saved.',
      buttons: [{ text: 'Keep building', role: 'cancel' }, { text: 'Discard', role: 'destructive', handler: close }],
    })
    await alert.present()
  }

  async function saveAs(name: string, overwrite: boolean): Promise<void> {
    const { start, moveIds } = state.value
    if (start === null || moveIds.length === 0) return
    const target = overwrite ? editing.value : undefined
    const saved = (target && (await routes.update(target.id, start, moveIds, name))) || (await routes.create(name, start, moveIds))
    close()
    deps.onSaved(saved)
    await deps.toast('Saved to my routes')
  }

  async function promptSave(): Promise<void> {
    if (state.value.moveIds.length === 0) return void deps.toast('Add at least one move before saving.')
    const named = (d: { name?: string }): string => (d.name ?? '').trim() || editing.value?.name || 'My route'
    const alert = await alertController.create({
      header: editing.value ? 'Save changes' : 'Save route',
      inputs: [{ name: 'name', type: 'text', value: editing.value?.name ?? '', placeholder: 'e.g. My A game', attributes: { maxlength: MAX_ROUTE_NAME } }],
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        ...(editing.value ? [{ text: 'Save as new', handler: (d: { name?: string }) => void saveAs(named(d), false) }] : []),
        { text: 'Save', handler: (d: { name?: string }) => void saveAs(named(d), true) },
      ],
    })
    await alert.present()
  }

  function share(): void {
    const { start, moveIds } = state.value
    if (start !== null && moveIds.length) void deps.share({ name: editing.value?.name ?? 'My route', start, moves: moveIds })
  }

  const choiceCount = computed(() => [...choices.value.values()].flat().length)
  const canUndo = computed(() => rb.canUndo(builder.value))
  const pickTitle = computed(() => (pickFor.value ? `Moves to ${data.stationName(pickFor.value)}` : `From ${data.stationName(end.value ?? '')}`))

  return {
    active, state, stops, end, finished, choices, routeIds, hidden, marks, highlight, highlightStations, focus, rows,
    movesOpen, pickTitle, canUndo, choiceCount, begin, add, tap, showMoves, undo, clearAll, cut, exit, promptSave, share,
  }
}

export type RouteBuilderApi = ReturnType<typeof useRouteBuilder>
