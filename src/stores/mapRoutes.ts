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

interface Payload {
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

/** Drops individually malformed routes rather than discarding the whole file. */
function parse(raw: unknown): Payload | null {
  if (typeof raw !== 'object' || raw === null) return null
  const record = raw as Record<string, unknown>
  if (typeof record['seeded'] !== 'boolean' || !Array.isArray(record['routes'])) return null
  return { seeded: record['seeded'], routes: record['routes'].filter(isSavedRoute) }
}

function newId(): string {
  return `mr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export const useMapRoutesStore = defineStore('mapRoutes', () => {
  const routes = ref<SavedRoute[]>([])
  const seeded = ref(false)
  const hydrated = ref(false)

  const count = computed(() => routes.value.length)
  const sorted = computed(() => [...routes.value].sort((a, b) => b.updatedAt - a.updatedAt))

  function find(id: string): SavedRoute | undefined {
    return routes.value.find((r) => r.id === id)
  }

  async function persist(): Promise<void> {
    await save(StorageKeys.mapRoutes, { seeded: seeded.value, routes: routes.value })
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

  async function remove(id: string): Promise<void> {
    const index = routes.value.findIndex((r) => r.id === id)
    if (index === -1) return
    routes.value.splice(index, 1)
    await persist()
  }

  /**
   * Loads saved routes. On a first run — or after corrupt or unreadable data,
   * which falls back to the same defaults — the bundled example is added once.
   */
  async function hydrate(example: RouteRef | null = null): Promise<void> {
    const data = await load<Payload>(StorageKeys.mapRoutes, parse, { seeded: false, routes: [] })
    routes.value = data.routes
    seeded.value = data.seeded
    if (!seeded.value && example) {
      seeded.value = true
      await create(example.name, example.start, example.moves)
    }
    hydrated.value = true
  }

  return { routes, seeded, hydrated, count, sorted, find, create, rename, remove, hydrate }
})
