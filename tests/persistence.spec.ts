import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { rawStorage } from './setup'
import { useRoutinesStore } from '@/stores/routines'
import { useFavoritesStore } from '@/stores/favorites'
import { useSettingsStore } from '@/stores/settings'
import { load, save, StorageKeys, asStringArray } from '@/utils/storage'
import type { ContentItem, Move } from '@/types/content'

function move(id: string): Move {
  return {
    id,
    type: 'move',
    name: id,
    aliases: [],
    moveType: 'submission',
    position: 'mount',
    category: 'submissions',
    difficulty: 'fundamental',
    giNoGi: 'both',
    description: 'A description long enough to be valid.',
    keyDetails: [],
    commonMistakes: [],
    relatedMoves: [],
  }
}

const drillItem = (id: string): ContentItem => ({ ...move(id), type: 'drill' } as unknown as ContentItem)

beforeEach(() => {
  rawStorage.reset()
  setActivePinia(createPinia())
})

describe('storage', () => {
  it('round-trips a value through the versioned envelope', async () => {
    await save('k', { hello: 'world' })
    const parsed: unknown = JSON.parse(rawStorage.peek('k') ?? '{}')
    expect(parsed).toEqual({ v: 1, data: { hello: 'world' } })
  })

  it('falls back when the key is absent', async () => {
    expect(await load('missing', asStringArray, ['default'])).toEqual(['default'])
  })

  it('falls back on malformed JSON rather than throwing', async () => {
    rawStorage.seed('k', '{not json')
    expect(await load('k', asStringArray, [])).toEqual([])
  })

  it('falls back when the envelope is missing', async () => {
    rawStorage.seed('k', JSON.stringify(['a', 'b']))
    expect(await load('k', asStringArray, [])).toEqual([])
  })

  it('falls back on a future schema version', async () => {
    rawStorage.seed('k', JSON.stringify({ v: 99, data: ['a'] }))
    expect(await load('k', asStringArray, [])).toEqual([])
  })

  it('falls back when the parser rejects the payload shape', async () => {
    rawStorage.seed('k', JSON.stringify({ v: 1, data: [1, 2, 3] }))
    expect(await load('k', asStringArray, [])).toEqual([])
  })
})

describe('routines store', () => {
  it('creates a routine and persists it', async () => {
    const store = useRoutinesStore()
    const routine = await store.create('Monday guard work')
    expect(store.count).toBe(1)
    expect(routine.name).toBe('Monday guard work')
    expect(routine.drillIds).toEqual([])
    expect(rawStorage.peek(StorageKeys.routines)).toContain('Monday guard work')
  })

  it('falls back to a default name when given only whitespace', async () => {
    const store = useRoutinesStore()
    expect((await store.create('   ')).name).toBe('Untitled routine')
  })

  it('creates with an initial drill list without aliasing the input array', async () => {
    const store = useRoutinesStore()
    const input = ['a', 'b']
    const routine = await store.create('R', input)
    input.push('c')
    expect(routine.drillIds).toEqual(['a', 'b'])
  })

  it('renames a routine', async () => {
    const store = useRoutinesStore()
    const routine = await store.create('Old')
    await store.rename(routine.id, 'New')
    expect(store.find(routine.id)?.name).toBe('New')
  })

  it('keeps the old name when renaming to whitespace', async () => {
    const store = useRoutinesStore()
    const routine = await store.create('Keep me')
    await store.rename(routine.id, '  ')
    expect(store.find(routine.id)?.name).toBe('Keep me')
  })

  it('deletes a routine', async () => {
    const store = useRoutinesStore()
    const routine = await store.create('Doomed')
    await store.remove(routine.id)
    expect(store.count).toBe(0)
  })

  it('ignores operations on unknown ids', async () => {
    const store = useRoutinesStore()
    await store.rename('nope', 'x')
    await store.remove('nope')
    await store.addDrills('nope', ['a'])
    await store.reorder('nope', 0, 1)
    expect(store.count).toBe(0)
  })

  it('appends drills and skips duplicates', async () => {
    const store = useRoutinesStore()
    const routine = await store.create('R', ['a'])
    await store.addDrills(routine.id, ['b', 'a', 'c', 'b'])
    expect(store.find(routine.id)?.drillIds).toEqual(['a', 'b', 'c'])
  })

  it('removes a single drill', async () => {
    const store = useRoutinesStore()
    const routine = await store.create('R', ['a', 'b', 'c'])
    await store.removeDrill(routine.id, 'b')
    expect(store.find(routine.id)?.drillIds).toEqual(['a', 'c'])
  })

  it('reorders drills forward and backward', async () => {
    const store = useRoutinesStore()
    const routine = await store.create('R', ['a', 'b', 'c', 'd'])

    await store.reorder(routine.id, 0, 2)
    expect(store.find(routine.id)?.drillIds).toEqual(['b', 'c', 'a', 'd'])

    await store.reorder(routine.id, 3, 0)
    expect(store.find(routine.id)?.drillIds).toEqual(['d', 'b', 'c', 'a'])
  })

  it('ignores out-of-range and no-op reorders', async () => {
    const store = useRoutinesStore()
    const routine = await store.create('R', ['a', 'b'])

    await store.reorder(routine.id, 0, 0)
    await store.reorder(routine.id, -1, 1)
    await store.reorder(routine.id, 0, 5)
    await store.reorder(routine.id, 9, 0)
    expect(store.find(routine.id)?.drillIds).toEqual(['a', 'b'])
  })

  it('survives a full persistence round-trip into a fresh store', async () => {
    const first = useRoutinesStore()
    const routine = await first.create('Persisted', ['a', 'b', 'c'])
    await first.reorder(routine.id, 2, 0)

    setActivePinia(createPinia())
    const second = useRoutinesStore()
    expect(second.hydrated).toBe(false)
    await second.hydrate()

    expect(second.hydrated).toBe(true)
    expect(second.count).toBe(1)
    expect(second.routines[0]?.name).toBe('Persisted')
    expect(second.routines[0]?.drillIds).toEqual(['c', 'a', 'b'])
  })

  it('hydrates to an empty list when storage is empty', async () => {
    const store = useRoutinesStore()
    await store.hydrate()
    expect(store.routines).toEqual([])
  })

  it('drops individually malformed routines but keeps the valid ones', async () => {
    rawStorage.seed(
      StorageKeys.routines,
      JSON.stringify({
        v: 1,
        data: [
          { id: 'ok', name: 'Good', drillIds: ['a'], createdAt: 1, updatedAt: 2 },
          { id: 'bad', name: 'No drill ids' },
          { id: 'worse', name: 'Wrong types', drillIds: [1, 2], createdAt: 1, updatedAt: 2 },
          'not an object',
        ],
      }),
    )
    const store = useRoutinesStore()
    await store.hydrate()
    expect(store.routines.map((r) => r.id)).toEqual(['ok'])
  })

  it('recovers to an empty list from a corrupt payload', async () => {
    rawStorage.seed(StorageKeys.routines, '{{{')
    const store = useRoutinesStore()
    await store.hydrate()
    expect(store.routines).toEqual([])
  })

  it('sorts by most recently updated', async () => {
    const store = useRoutinesStore()
    const a = await store.create('A')
    const b = await store.create('B')
    // Force a distinct timestamp so the ordering is deterministic.
    const target = store.find(a.id)
    if (target) target.updatedAt = Date.now() + 1000
    expect(store.sorted.map((r) => r.id)).toEqual([a.id, b.id])
    expect(store.sorted[1]?.id).toBe(b.id)
  })
})

describe('favorites store', () => {
  it('toggles a move on and off', async () => {
    const store = useFavoritesStore()
    const armbar = move('armbar')

    expect(store.isFavorite(armbar)).toBe(false)
    await store.toggle(armbar)
    expect(store.isFavorite(armbar)).toBe(true)
    expect(store.count).toBe(1)

    await store.toggle(armbar)
    expect(store.isFavorite(armbar)).toBe(false)
    expect(store.count).toBe(0)
  })

  it('keeps move and drill favorites in separate lists', async () => {
    const store = useFavoritesStore()
    await store.toggle(move('armbar'))
    await store.toggle(drillItem('armbar'))

    expect(store.moveIds).toEqual(['armbar'])
    expect(store.drillIds).toEqual(['armbar'])
    expect(store.count).toBe(2)
  })

  it('survives a persistence round-trip', async () => {
    const first = useFavoritesStore()
    await first.toggle(move('armbar'))
    await first.toggle(move('kimura'))
    await first.toggle(drillItem('drill-reps'))

    setActivePinia(createPinia())
    const second = useFavoritesStore()
    await second.hydrate()

    expect(second.moveIds).toEqual(['armbar', 'kimura'])
    expect(second.drillIds).toEqual(['drill-reps'])
    expect(second.isFavorite(move('armbar'))).toBe(true)
  })

  it('recovers from a corrupt payload', async () => {
    rawStorage.seed(StorageKeys.favorites, JSON.stringify({ v: 1, data: { moves: 'nope' } }))
    const store = useFavoritesStore()
    await store.hydrate()
    expect(store.moveIds).toEqual([])
    expect(store.drillIds).toEqual([])
  })
})

describe('settings store', () => {
  it('defaults to following the system theme', async () => {
    const store = useSettingsStore()
    await store.hydrate()
    expect(store.theme).toBe('system')
  })

  it('persists a theme override', async () => {
    const first = useSettingsStore()
    await first.setTheme('dark')

    setActivePinia(createPinia())
    const second = useSettingsStore()
    await second.hydrate()
    expect(second.theme).toBe('dark')
  })

  it('ignores an unrecognised stored theme', async () => {
    rawStorage.seed(StorageKeys.settings, JSON.stringify({ v: 1, data: { theme: 'neon' } }))
    const store = useSettingsStore()
    await store.hydrate()
    expect(store.theme).toBe('system')
  })
})
