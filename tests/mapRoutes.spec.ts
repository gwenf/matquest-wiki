import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { rawStorage } from './setup'
import { useMapRoutesStore } from '@/stores/mapRoutes'
import { StorageKeys } from '@/utils/storage'
import { resolveLoose } from '@/utils/mapGraph'
import { TRACKS } from './mapFixture'
import type { RouteRef } from '@/types/map'

const KEY = StorageKeys.mapRoutes
const EXAMPLE: RouteRef = { name: 'Example A game', start: 'standing', moves: ['guard-pull', 'scissor-sweep'] }

const fresh = () => {
  setActivePinia(createPinia())
  return useMapRoutesStore()
}
const stored = (): { v: number; data: { seeded: boolean; routes: Array<Record<string, unknown>> } } =>
  JSON.parse(rawStorage.peek(KEY) ?? '{}')
const route = (id: string, name: string) => ({
  id, name, start: 'standing', moveIds: ['guard-pull'], createdAt: 1, updatedAt: 1,
})

beforeEach(() => {
  rawStorage.reset()
  setActivePinia(createPinia())
})

describe('mapRoutes store', () => {
  it('round-trips a saved route, including its start station', async () => {
    const store = useMapRoutesStore()
    await store.hydrate()
    const saved = await store.create('My A game', 'standing', ['guard-pull', 'scissor-sweep'])
    expect(stored().v).toBe(1)

    const reloaded = fresh()
    await reloaded.hydrate()
    expect(reloaded.routes).toEqual([saved])
    expect(reloaded.find(saved.id)).toMatchObject({ start: 'standing', moveIds: ['guard-pull', 'scissor-sweep'] })
  })

  it('renames and deletes', async () => {
    const store = useMapRoutesStore()
    const a = await store.create('First', 'standing', ['guard-pull'])
    const b = await store.create('Second', 'mount', ['back-take'])
    await store.rename(a.id, '  Renamed  ')
    await store.rename(b.id, '   ')
    await store.remove(b.id)
    await store.remove('nope')

    const reloaded = fresh()
    await reloaded.hydrate()
    expect(reloaded.routes.map((r) => r.name)).toEqual(['Renamed'])
  })

  it('trims names to 40 characters and never saves a blank one', async () => {
    const store = useMapRoutesStore()
    expect((await store.create('n'.repeat(90), 'standing', [])).name).toHaveLength(40)
    expect((await store.create('   ', 'standing', [])).name).toBe('My route')
  })

  it('seeds the example route on first run only', async () => {
    const store = useMapRoutesStore()
    await store.hydrate(EXAMPLE)
    expect(store.routes).toHaveLength(1)
    expect(store.routes[0]).toMatchObject({ name: 'Example A game', start: 'standing', moveIds: EXAMPLE.moves })

    const again = fresh()
    await again.hydrate(EXAMPLE)
    expect(again.routes).toHaveLength(1)
  })

  it('does not bring the example back after it is deleted', async () => {
    const store = useMapRoutesStore()
    await store.hydrate(EXAMPLE)
    const id = store.routes[0]?.id ?? ''
    await store.remove(id)

    const reloaded = fresh()
    await reloaded.hydrate(EXAMPLE)
    expect(reloaded.routes).toEqual([])
  })

  it('stays unseeded while there is no example to offer', async () => {
    const store = useMapRoutesStore()
    await store.hydrate(null)
    expect(store.routes).toEqual([])
    const later = fresh()
    await later.hydrate(EXAMPLE)
    expect(later.routes).toHaveLength(1)
  })

  it.each([
    ['malformed JSON', '{not json'],
    ['a bare array with no envelope', JSON.stringify([route('a', 'A')])],
    ['the wrong payload shape', JSON.stringify({ v: 1, data: [route('a', 'A')] })],
    ['a payload of the wrong types', JSON.stringify({ v: 1, data: { seeded: 'yes', routes: {} } })],
    ['a future schema version', JSON.stringify({ v: 99, data: { seeded: true, routes: [route('a', 'A')] } })],
  ])('falls back to the defaults on %s', async (_label, value) => {
    rawStorage.seed(KEY, value)
    const store = useMapRoutesStore()
    await expect(store.hydrate(EXAMPLE)).resolves.toBeUndefined()
    expect(store.routes.map((r) => r.name)).toEqual(['Example A game'])
  })

  it('reads an older schema version', async () => {
    rawStorage.seed(KEY, JSON.stringify({ v: 0, data: { seeded: true, routes: [route('a', 'From v0')] } }))
    const store = useMapRoutesStore()
    await store.hydrate(EXAMPLE)
    expect(store.routes.map((r) => r.name)).toEqual(['From v0'])
  })

  it('drops individually malformed routes and keeps the good ones', async () => {
    const routes = [route('a', 'Good'), { id: 'b', name: 'No start', moveIds: [] }, null, { ...route('c', 'Bad ids'), moveIds: [1] }]
    rawStorage.seed(KEY, JSON.stringify({ v: 1, data: { seeded: true, routes } }))
    const store = useMapRoutesStore()
    await store.hydrate()
    expect(store.routes.map((r) => r.name)).toEqual(['Good'])
  })

  it('a saved route pointing at a move that no longer exists loses that step, not the route', async () => {
    const store = useMapRoutesStore()
    const saved = await store.create('Old', 'standing', ['guard-pull', 'removed-in-v2', 'scissor-sweep'])
    const { steps, dropped } = resolveLoose(TRACKS, saved.start, saved.moveIds)
    expect(dropped).toBe(1)
    expect(steps.map((t) => t.move)).toEqual(['guard-pull', 'scissor-sweep'])
  })
})

describe('route draft', () => {
  it('saves a draft and reads it back after a restart', async () => {
    const store = useMapRoutesStore()
    await store.hydrate()
    await store.setDraft({ start: 'standing', moveIds: ['guard-pull', 'scissor-sweep'], editingId: null })
    expect(stored().v).toBe(1)

    const reloaded = fresh()
    await reloaded.hydrate()
    expect(reloaded.draft).toEqual({ start: 'standing', moveIds: ['guard-pull', 'scissor-sweep'], editingId: null })
  })

  it('keeps a draft with no start yet, and clears one', async () => {
    const store = useMapRoutesStore()
    await store.hydrate()
    await store.setDraft({ start: null, moveIds: [], editingId: null })
    let reloaded = fresh()
    await reloaded.hydrate()
    expect(reloaded.draft).toEqual({ start: null, moveIds: [], editingId: null })

    await reloaded.setDraft(null)
    reloaded = fresh()
    await reloaded.hydrate()
    expect(reloaded.draft).toBeNull()
  })

  it('reads a payload written before drafts existed', async () => {
    rawStorage.seed(KEY, JSON.stringify({ v: 1, data: { seeded: true, routes: [route('a', 'A')] } }))
    const store = useMapRoutesStore()
    await store.hydrate()
    expect(store.draft).toBeNull()
    expect(store.routes).toHaveLength(1)
  })

  it('drops a corrupt draft but keeps the saved routes', async () => {
    for (const draft of ['nope', { start: 7, moveIds: [] }, { start: 'standing', moveIds: 'guard-pull' }]) {
      rawStorage.reset()
      rawStorage.seed(KEY, JSON.stringify({ v: 1, data: { seeded: true, routes: [route('a', 'A')], draft } }))
      const store = fresh()
      await store.hydrate()
      expect(store.draft).toBeNull()
      expect(store.routes).toHaveLength(1)
    }
  })

  it('updates a saved route in place and forgets the edit link when it is deleted', async () => {
    const store = useMapRoutesStore()
    await store.hydrate()
    const saved = await store.create('A game', 'standing', ['guard-pull'])
    await store.update(saved.id, 'standing', ['double-leg', 'mount-transition'], 'B game')
    expect(store.find(saved.id)).toMatchObject({ name: 'B game', moveIds: ['double-leg', 'mount-transition'] })
    expect(resolveLoose(TRACKS, 'standing', store.find(saved.id)?.moveIds ?? []).dropped).toBe(0)

    await store.setDraft({ start: 'standing', moveIds: ['double-leg'], editingId: saved.id })
    await store.remove(saved.id)
    expect(store.draft?.editingId).toBeNull()
  })
})
