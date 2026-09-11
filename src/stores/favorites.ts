import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { ContentItem } from '@/types/content'
import { asStringArray, load, save, StorageKeys } from '@/utils/storage'

interface FavoritesPayload {
  moves: string[]
  drills: string[]
}

function parse(raw: unknown): FavoritesPayload | null {
  if (typeof raw !== 'object' || raw === null) return null
  const record = raw as Record<string, unknown>
  const moves = asStringArray(record['moves'])
  const drills = asStringArray(record['drills'])
  if (moves === null || drills === null) return null
  return { moves, drills }
}

export const useFavoritesStore = defineStore('favorites', () => {
  const moveIds = ref<string[]>([])
  const drillIds = ref<string[]>([])
  const hydrated = ref(false)

  const moveSet = computed(() => new Set(moveIds.value))
  const drillSet = computed(() => new Set(drillIds.value))
  const count = computed(() => moveIds.value.length + drillIds.value.length)

  function isFavorite(item: ContentItem): boolean {
    return item.type === 'move' ? moveSet.value.has(item.id) : drillSet.value.has(item.id)
  }

  async function persist(): Promise<void> {
    await save(StorageKeys.favorites, { moves: moveIds.value, drills: drillIds.value })
  }

  async function toggle(item: ContentItem): Promise<void> {
    const list = item.type === 'move' ? moveIds : drillIds
    const index = list.value.indexOf(item.id)
    if (index === -1) list.value.push(item.id)
    else list.value.splice(index, 1)
    await persist()
  }

  async function hydrate(): Promise<void> {
    const data = await load<FavoritesPayload>(StorageKeys.favorites, parse, {
      moves: [],
      drills: [],
    })
    moveIds.value = data.moves
    drillIds.value = data.drills
    hydrated.value = true
  }

  return { moveIds, drillIds, hydrated, count, isFavorite, toggle, hydrate }
})
