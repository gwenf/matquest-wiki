import { computed } from 'vue'
import type { Ref } from 'vue'
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  DRILL_TYPE_LABELS,
  GI_NO_GI_LABELS,
  MOVE_TYPE_LABELS,
  POSITION_LABELS,
} from '@/types/content'
import type { Filters } from '@/utils/search'

export interface FilterChip {
  key: string
  label: string
  group: keyof Filters
  value: string | null
}

/**
 * Flattens the active filters into removable chips. `value: null` marks a
 * boolean group (favorites, has video) that is cleared rather than having an item removed.
 */
export function useFilterChips(filters: Ref<Filters>): {
  chips: Ref<FilterChip[]>
  removeChip: (chip: FilterChip) => void
} {
  const chips = computed<FilterChip[]>(() => {
    const f = filters.value
    const out: FilterChip[] = []

    const push = (group: keyof Filters, values: readonly string[], label: (v: string) => string): void => {
      for (const v of values) out.push({ key: `${group}:${v}`, label: label(v), group, value: v })
    }

    push('types', f.types, (v) => (v === 'move' ? 'Moves' : 'Drills'))
    push('categories', f.categories, (v) => CATEGORY_LABELS[v as keyof typeof CATEGORY_LABELS])
    push('positions', f.positions, (v) => POSITION_LABELS[v as keyof typeof POSITION_LABELS])
    push('moveTypes', f.moveTypes, (v) => MOVE_TYPE_LABELS[v as keyof typeof MOVE_TYPE_LABELS])
    push('drillTypes', f.drillTypes, (v) => DRILL_TYPE_LABELS[v as keyof typeof DRILL_TYPE_LABELS])
    push('difficulties', f.difficulties, (v) => DIFFICULTY_LABELS[v as keyof typeof DIFFICULTY_LABELS])
    push('giNoGi', f.giNoGi, (v) => GI_NO_GI_LABELS[v as keyof typeof GI_NO_GI_LABELS])

    if (f.favoritesOnly) {
      out.push({ key: 'favoritesOnly', label: 'Favorites', group: 'favoritesOnly', value: null })
    }
    if (f.hasVideo) {
      out.push({ key: 'hasVideo', label: 'Has video', group: 'hasVideo', value: null })
    }
    return out
  })

  function removeChip(chip: FilterChip): void {
    if (chip.value === null) {
      filters.value = { ...filters.value, [chip.group]: false }
      return
    }
    const current = filters.value[chip.group] as unknown as string[]
    filters.value = {
      ...filters.value,
      [chip.group]: current.filter((v) => v !== chip.value),
    }
  }

  return { chips, removeChip }
}
