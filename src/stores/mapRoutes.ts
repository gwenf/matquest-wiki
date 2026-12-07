import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { RouteRef } from '@/types/map'
import { cleanRouteName } from '@/utils/routeLink'
import { asStringArray, load, save, StorageKeys } from '@/utils/storage'

export interface SavedRoute {
  id: string
  name: string
  /** The station the route leaves from; move ids are resolved from here. */
  start: string
  moveIds: string[]
  createdAt: number
  updatedAt: number
}

/** A route being built on the map. Kept so it survives a tab switch or a restart. */
export interface RouteDraft {
  start: string | null
  moveIds: string[]
  /** The saved route being edited, if the builder was opened from one. */
  editingId: string | null
}

interface Payload {
  draft: RouteDraft | null
  /** Set once the example route has been offered, so deleting it is permanent. */
  seeded: boolean
  routes: SavedRoute[]
}

function isSavedRoute(raw: unknown): raw is SavedRoute {
  if (typeof raw !== 'object' || raw === null) return false
  const r = raw as Record<string, unknown>
  return (
    typeof r['id'] === 'string' &&
    typeof r['name'] === 'string' &&
    typeof r['start'] === 'string' &&
    asStringArray(r['moveIds']) !== null &&
    typeof r['createdAt'] === 'number' &&
    typeof r['updatedAt'] === 'number'
  )
}

/** A draft is optional: payloads written before the builder existed have none. */
function parseDraft(raw: unknown): RouteDraft | null {
  if (typeof raw !== 'object' || raw === null) return null
  const d = raw as Record<string, unknown>
  const moveIds = asStringArray(d['moveIds'])
  const start = d['start']
  const editingId = d['editingId']
  if (moveIds === null || (start !== null && typeof start !== 'string')) return null
  return { start, moveIds, editingId: typeof editingId === 'string' ? editingId : null }
}

/** Drops individually malformed routes rather than discarding the whole file. */
function parse(raw: unknown): Payload | null {
  if (typeof raw !== 'object' || raw === null) return null
  const record = raw as Record<string, unknown>
  if (typeof record['seeded'] !== 'boolean' || !Array.isArray(record['routes'])) return null
  return { seeded: record['seeded'], routes: record['routes'].filter(isSavedRoute), draft: parseDraft(record['draft']) }
}

function newId(): string {
  return `mr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export const useMapRoutesStore = defineStore('mapRoutes', () => {
  const routes = ref<SavedRoute[]>([])
  const seeded = ref(false)
  const draft = ref<RouteDraft | null>(null)
  const hydrated = ref(false)

  const count = computed(() => routes.value.length)
  const sorted = computed(() => [...routes.value].sort((a, b) => b.updatedAt - a.updatedAt))

  function find(id: string): SavedRoute | undefined {
    return routes.value.find((r) => r.id === id)
  }

  async function persist(): Promise<void> {
    await save(StorageKeys.mapRoutes, { seeded: seeded.value, routes: routes.value, draft: draft.value })
  }

  async function create(name: string, start: string, moveIds: string[]): Promise<SavedRoute> {
    const now = Date.now()
    const route: SavedRoute = {
      id: newId(),
      name: cleanRouteName(name) || 'My route',
      start,
      moveIds: [...moveIds],
      createdAt: now,
      updatedAt: now,
    }
    routes.value.push(route)
    await persist()
    return route
  }

  async function rename(id: string, name: string): Promise<void> {
    const route = find(id)
    if (!route) return
    route.name = cleanRouteName(name) || route.name
    route.updatedAt = Date.now()
    await persist()
  }

  /** Replaces a saved route's steps, and optionally its name. */
  async function update(id: string, start: string, moveIds: string[], name?: string): Promise<SavedRoute | undefined> {
    const route = find(id)
    if (!route) return undefined
    route.start = start
    route.moveIds = [...moveIds]
    if (name !== undefined) route.name = cleanRouteName(name) || route.name
    route.updatedAt = Date.now()
    await persist()
    return route
  }

  async function setDraft(next: RouteDraft | null): Promise<void> {
    draft.value = next ? { start: next.start, moveIds: [...next.moveIds], editingId: next.editingId } : null
    await persist()
  }

  async function remove(id: string): Promise<void> {
    const index = routes.value.findIndex((r) => r.id === id)
    if (index === -1) return
    routes.value.splice(index, 1)
    if (draft.value?.editingId === id) draft.value = { ...draft.value, editingId: null }
    await persist()
  }

  /**
   * Loads saved routes. On a first run — or after corrupt or unreadable data,
   * which falls back to the same defaults — the bundled example is added once.
   */
  async function hydrate(example: RouteRef | null = null): Promise<void> {
    const data = await load<Payload>(StorageKeys.mapRoutes, parse, { seeded: false, routes: [], draft: null })
    routes.value = data.routes
    seeded.value = data.seeded
    draft.value = data.draft
    if (!seeded.value && example) {
      seeded.value = true
      await create(example.name, example.start, example.moves)
    }
    hydrated.value = true
  }

  return { routes, seeded, draft, hydrated, count, sorted, find, create, rename, update, setDraft, remove, hydrate }
})
