/** The map's two filters, as plain predicates over moves. */
import { DIFFICULTIES } from '@/types/content'
import type { Difficulty, GiNoGi, Move } from '@/types/content'
import { passesGiNoGi } from './search'

export type GiChoice = 'all' | 'gi' | 'no-gi'

export interface MapFilters {
  /** Moves above this level are hidden. `advanced` shows everything. */
  maxDifficulty: Difficulty
  gi: GiChoice
}

export const DEFAULT_MAP_FILTERS: MapFilters = { maxDifficulty: 'advanced', gi: 'all' }

export function passesDifficulty(max: Difficulty, value: Difficulty): boolean {
  return DIFFICULTIES.indexOf(value) <= DIFFICULTIES.indexOf(max)
}

/** Uses the library's lenient rule: a move marked `both` passes either choice. */
export function moveVisible(move: Pick<Move, 'difficulty' | 'giNoGi'>, filters: MapFilters): boolean {
  const selected: GiNoGi[] = filters.gi === 'all' ? [] : [filters.gi]
  return passesDifficulty(filters.maxDifficulty, move.difficulty) && passesGiNoGi(selected, move.giNoGi)
}
