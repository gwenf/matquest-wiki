/**
 * The route builder as a pure state machine: a start station, the moves taken
 * from it, and an undo history. No Vue and no storage; every function returns
 * a new builder and leaves its input alone.
 *
 * A route is finished when it reaches a station nothing leaves (a submission).
 */
import type { MapTrack } from '@/types/map'
import { resolveRoute } from './mapGraph'
import { findRoute } from './route'
import { MAX_ROUTE_MOVES } from './routeLink'

export interface BuilderState {
  start: string | null
  moveIds: string[]
}

export interface Builder {
  state: BuilderState
  /** Earlier states, oldest first. `undo` pops the last one. */
  past: BuilderState[]
}

export type Allowed = (track: MapTrack) => boolean
const MAX_UNDO = 60
const EMPTY: BuilderState = { start: null, moveIds: [] }
const anything: Allowed = () => true

export const emptyBuilder = (): Builder => ({ state: EMPTY, past: [] })

/**
 * A builder for an existing route. Steps that no longer connect on this map are
 * cut off, so a stale draft opens as far as it still makes sense.
 */
export function builderFrom(tracks: MapTrack[], start: string | null, moveIds: string[]): Builder {
  if (start === null || !tracks.some((t) => t.from === start || t.to === start)) return emptyBuilder()
  const kept: string[] = []
  let at = start
  for (const id of moveIds.slice(0, MAX_ROUTE_MOVES)) {
    const track = tracks.find((t) => t.from === at && t.move === id)
    if (!track) break
    kept.push(id)
    at = track.to
  }
  return { state: { start, moveIds: kept }, past: [] }
}

function commit(b: Builder, state: BuilderState): Builder {
  return { state, past: [...b.past, b.state].slice(-MAX_UNDO) }
}

export function stepsOf(state: BuilderState, tracks: MapTrack[]): MapTrack[] {
  return state.start === null ? [] : (resolveRoute(tracks, state.start, state.moveIds) ?? [])
}

/** The stations the route visits, start first. */
export function stopsOf(state: BuilderState, tracks: MapTrack[]): string[] {
  return state.start === null ? [] : [state.start, ...stepsOf(state, tracks).map((t) => t.to)]
}

export function endOf(state: BuilderState, tracks: MapTrack[]): string | null {
  const stops = stopsOf(state, tracks)
  return stops[stops.length - 1] ?? null
}

/** Finished means at least one move, ending where no track leaves. */
export function isFinished(state: BuilderState, tracks: MapTrack[]): boolean {
  const end = endOf(state, tracks)
  return state.moveIds.length > 0 && end !== null && !tracks.some((t) => t.from === end)
}

export const isFull = (state: BuilderState): boolean => state.moveIds.length >= MAX_ROUTE_MOVES

/**
 * What can be added next: for each station one move away, the moves that go
 * there. More than one entry for a station means the user has to choose.
 */
export function choicesFrom(state: BuilderState, tracks: MapTrack[], allowed: Allowed = anything): Map<string, MapTrack[]> {
  const out = new Map<string, MapTrack[]>()
  const end = endOf(state, tracks)
  if (end === null || isFull(state)) return out
  for (const t of tracks) {
    if (t.from !== end || !allowed(t)) continue
    out.set(t.to, [...(out.get(t.to) ?? []), t])
  }
  return out
}

/** The shortest allowed way from the end of the route to `target`, if it fits under the cap. */
export function pathTo(state: BuilderState, tracks: MapTrack[], target: string, allowed: Allowed = anything): MapTrack[] | null {
  const end = endOf(state, tracks)
  if (end === null) return null
  const path = findRoute(tracks, end, target, allowed)
  if (!path || path.length === 0 || state.moveIds.length + path.length > MAX_ROUTE_MOVES) return null
  return path
}

/** Steps already on the route that the current filters would hide. They are marked, never removed. */
export function hiddenSteps(state: BuilderState, tracks: MapTrack[], allowed: Allowed): Set<string> {
  return new Set(stepsOf(state, tracks).filter((t) => !allowed(t)).map((t) => t.id))
}

export function setStart(b: Builder, tracks: MapTrack[], station: string): Builder {
  if (!tracks.some((t) => t.from === station)) return b
  return commit(b, { start: station, moveIds: [] })
}

/** Adds one move. Ignored when it does not leave the end of the route, or the route is full. */
export function addMove(b: Builder, tracks: MapTrack[], moveId: string): Builder {
  return addPath(b, tracks, [moveId])
}

/** Adds several moves as one step, so one undo takes them all back. All or nothing. */
export function addPath(b: Builder, tracks: MapTrack[], moveIds: string[]): Builder {
  if (b.state.start === null || moveIds.length === 0) return b
  const next = [...b.state.moveIds, ...moveIds]
  if (next.length > MAX_ROUTE_MOVES || resolveRoute(tracks, b.state.start, next) === null) return b
  return commit(b, { start: b.state.start, moveIds: next })
}

/** Cuts the route back to its `stop`th station; 0 is the start. */
export function truncate(b: Builder, stop: number): Builder {
  if (b.state.start === null || stop < 0 || stop >= b.state.moveIds.length) return b
  return commit(b, { start: b.state.start, moveIds: b.state.moveIds.slice(0, stop) })
}

export function clear(b: Builder): Builder {
  return b.state.start === null ? b : commit(b, EMPTY)
}

export function undo(b: Builder): Builder {
  const previous = b.past[b.past.length - 1]
  return previous ? { state: previous, past: b.past.slice(0, -1) } : b
}

export const canUndo = (b: Builder): boolean => b.past.length > 0
