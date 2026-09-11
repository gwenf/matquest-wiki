import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { load, save, StorageKeys } from '@/utils/storage'

export interface Routine {
  id: string
  name: string
  drillIds: string[]
  createdAt: number
  updatedAt: number
}

function isRoutine(raw: unknown): raw is Routine {
  if (typeof raw !== 'object' || raw === null) return false
  const r = raw as Record<string, unknown>
  return (
    typeof r['id'] === 'string' &&
    typeof r['name'] === 'string' &&
    Array.isArray(r['drillIds']) &&
    (r['drillIds'] as unknown[]).every((d) => typeof d === 'string') &&
    typeof r['createdAt'] === 'number' &&
    typeof r['updatedAt'] === 'number'
  )
}

/** Drops individually malformed routines rather than discarding the whole file. */
function parse(raw: unknown): Routine[] | null {
  if (!Array.isArray(raw)) return null
  return raw.filter(isRoutine)
}

function newId(): string {
  return `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export const useRoutinesStore = defineStore('routines', () => {
  const routines = ref<Routine[]>([])
  const hydrated = ref(false)

  const count = computed(() => routines.value.length)
  const sorted = computed(() => [...routines.value].sort((a, b) => b.updatedAt - a.updatedAt))

  function find(id: string): Routine | undefined {
    return routines.value.find((r) => r.id === id)
  }

  async function persist(): Promise<void> {
    await save(StorageKeys.routines, routines.value)
  }

  function touch(routine: Routine): void {
    routine.updatedAt = Date.now()
  }

  async function create(name: string, drillIds: string[] = []): Promise<Routine> {
    const now = Date.now()
    const routine: Routine = {
      id: newId(),
      name: name.trim() || 'Untitled routine',
      drillIds: [...drillIds],
      createdAt: now,
      updatedAt: now,
    }
    routines.value.push(routine)
    await persist()
    return routine
  }

  async function rename(id: string, name: string): Promise<void> {
    const routine = find(id)
    if (!routine) return
    routine.name = name.trim() || routine.name
    touch(routine)
    await persist()
  }

  async function remove(id: string): Promise<void> {
    const index = routines.value.findIndex((r) => r.id === id)
    if (index === -1) return
    routines.value.splice(index, 1)
    await persist()
  }

  /** Appends only drills not already present, preserving the existing order. */
  async function addDrills(id: string, drillIds: string[]): Promise<void> {
    const routine = find(id)
    if (!routine) return
    const existing = new Set(routine.drillIds)
    for (const drillId of drillIds) {
      if (!existing.has(drillId)) {
        routine.drillIds.push(drillId)
        existing.add(drillId)
      }
    }
    touch(routine)
    await persist()
  }

  async function removeDrill(id: string, drillId: string): Promise<void> {
    const routine = find(id)
    if (!routine) return
    const index = routine.drillIds.indexOf(drillId)
    if (index === -1) return
    routine.drillIds.splice(index, 1)
    touch(routine)
    await persist()
  }

  /** Moves one drill within the routine. Out-of-range indices are ignored. */
  async function reorder(id: string, from: number, to: number): Promise<void> {
    const routine = find(id)
    if (!routine) return
    const { drillIds } = routine
    if (from < 0 || from >= drillIds.length || to < 0 || to >= drillIds.length) return
    if (from === to) return
    const [moved] = drillIds.splice(from, 1)
    if (moved === undefined) return
    drillIds.splice(to, 0, moved)
    touch(routine)
    await persist()
  }

  async function hydrate(): Promise<void> {
    routines.value = await load<Routine[]>(StorageKeys.routines, parse, [])
    hydrated.value = true
  }

  return {
    routines,
    hydrated,
    count,
    sorted,
    find,
    create,
    rename,
    remove,
    addDrills,
    removeDrill,
    reorder,
    hydrate,
  }
})
