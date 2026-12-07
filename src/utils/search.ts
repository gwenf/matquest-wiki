/**
 * Pure search and filter logic over the bundled content.
 *
 * No Vue, no stores, no side effects — everything here is a plain function over
 * plain data so it can be tested directly and reasoned about in isolation.
 */
import type {
  Category,
  ContentItem,
  Difficulty,
  DrillType,
  GiNoGi,
  MoveType,
  Position,
} from '@/types/content'
import { isMove } from '@/types/content'

/**
 * Lowercase, strip diacritics, collapse punctuation to single spaces.
 * Lets "Mata Leao" match "Mata Leão" and "de-la-riva" match "De La Riva".
 */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const SCORE = {
  exactName: 100,
  namePrefix: 70,
  nameWord: 55,
  nameSubstring: 40,
  aliasExact: 60,
  aliasPartial: 35,
  facet: 20,
  description: 10,
} as const

/** Fields other than name/alias that are worth matching against. */
function facetText(item: ContentItem): string {
  const shared = [item.position, item.category, item.difficulty, item.giNoGi]
  return normalize(
    isMove(item)
      ? [...shared, item.moveType, item.origin ?? ''].join(' ')
      : [...shared, item.drillType, item.focusArea].join(' '),
  )
}

/**
 * Relevance score for one item against one query. Returns 0 for no match.
 * Higher is better; the weights are tuned so a name match always outranks a
 * description match no matter how many times the word appears.
 */
export function scoreItem(item: ContentItem, query: string): number {
  const q = normalize(query)
  if (!q) return 0

  const name = normalize(item.name)
  let score = 0

  if (name === q) {
    score += SCORE.exactName
  } else if (name.startsWith(q)) {
    score += SCORE.namePrefix
  } else if (name.split(' ').includes(q)) {
    score += SCORE.nameWord
  } else if (name.includes(q)) {
    score += SCORE.nameSubstring
  }

  for (const alias of isMove(item) ? item.aliases : []) {
    const a = normalize(alias)
    if (a === q) {
      score += SCORE.aliasExact
      break
    }
    if (a.includes(q)) {
      score += SCORE.aliasPartial
      break
    }
  }

  if (score === 0 && facetText(item).includes(q)) score += SCORE.facet
  if (score === 0 && normalize(item.description).includes(q)) score += SCORE.description

  return score
}

export interface Filters {
  types: Array<'move' | 'drill'>
  moveTypes: MoveType[]
  drillTypes: DrillType[]
  positions: Position[]
  categories: Category[]
  difficulties: Difficulty[]
  giNoGi: GiNoGi[]
  favoritesOnly: boolean
  hasVideo: boolean
}

export function emptyFilters(): Filters {
  return {
    types: [],
    moveTypes: [],
    drillTypes: [],
    positions: [],
    categories: [],
    difficulties: [],
    giNoGi: [],
    favoritesOnly: false,
    hasVideo: false,
  }
}

export function countActiveFilters(filters: Filters): number {
  return (
    filters.types.length +
    filters.moveTypes.length +
    filters.drillTypes.length +
    filters.positions.length +
    filters.categories.length +
    filters.difficulties.length +
    filters.giNoGi.length +
    (filters.favoritesOnly ? 1 : 0) +
    (filters.hasVideo ? 1 : 0)
  )
}

/** An empty group means "no constraint", so it passes everything. */
function passes<T>(selected: T[], value: T): boolean {
  return selected.length === 0 || selected.includes(value)
}

/**
 * `both` content satisfies a gi or no-gi filter, since it is valid for either.
 * Without this, filtering by "gi" would hide almost the entire library.
 */
export function passesGiNoGi(selected: GiNoGi[], value: GiNoGi): boolean {
  if (selected.length === 0) return true
  if (value === 'both') return true
  return selected.includes(value) || selected.includes('both')
}

export function matchesFilters(
  item: ContentItem,
  filters: Filters,
  isFavorite: (item: ContentItem) => boolean,
): boolean {
  if (!passes(filters.types, item.type)) return false
  if (!passes(filters.positions, item.position)) return false
  if (!passes(filters.categories, item.category)) return false
  if (!passes(filters.difficulties, item.difficulty)) return false
  if (!passesGiNoGi(filters.giNoGi, item.giNoGi)) return false
  if (filters.favoritesOnly && !isFavorite(item)) return false
  // Only moves carry videos, so this hides every drill.
  if (filters.hasVideo && !(isMove(item) && (item.videos?.length ?? 0) > 0)) return false

  // A type-specific group, once used, implies you want that content type:
  // picking a move type hides drills, and picking a drill type hides moves.
  if (isMove(item)) {
    if (filters.drillTypes.length > 0) return false
    if (!passes(filters.moveTypes, item.moveType)) return false
  } else {
    if (filters.moveTypes.length > 0) return false
    if (!passes(filters.drillTypes, item.drillType)) return false
  }

  return true
}

const byName = (a: ContentItem, b: ContentItem): number => a.name.localeCompare(b.name)

/** Score, drop non-matches, sort by relevance then name. */
export function searchContent(items: ContentItem[], query: string): ContentItem[] {
  if (!normalize(query)) return [...items].sort(byName)

  return items
    .map((item) => ({ item, score: scoreItem(item, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || byName(a.item, b.item))
    .map((entry) => entry.item)
}

export function applyFilters(
  items: ContentItem[],
  filters: Filters,
  isFavorite: (item: ContentItem) => boolean,
): ContentItem[] {
  return items.filter((item) => matchesFilters(item, filters, isFavorite))
}

/** Filter first (cheap), then score the survivors. */
export function filterAndSearch(
  items: ContentItem[],
  query: string,
  filters: Filters,
  isFavorite: (item: ContentItem) => boolean = () => false,
): ContentItem[] {
  return searchContent(applyFilters(items, filters, isFavorite), query)
}
