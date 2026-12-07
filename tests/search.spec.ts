import { describe, expect, it } from 'vitest'
import {
  applyFilters,
  countActiveFilters,
  emptyFilters,
  filterAndSearch,
  matchesFilters,
  normalize,
  scoreItem,
  searchContent,
} from '@/utils/search'
import type { Filters } from '@/utils/search'
import type { ContentItem, Drill, Move } from '@/types/content'

function move(overrides: Partial<Move> = {}): Move {
  return {
    id: 'armbar',
    type: 'move',
    name: 'Armbar',
    aliases: ['Juji gatame'],
    moveType: 'submission',
    position: 'closed-guard',
    category: 'submissions',
    difficulty: 'fundamental',
    giNoGi: 'both',
    description: 'A joint lock that hyperextends the elbow.',
    keyDetails: ['Pinch the knees together.'],
    commonMistakes: ['Letting the knees come apart.'],
    relatedMoves: [],
    ...overrides,
  }
}

function drill(overrides: Partial<Drill> = {}): Drill {
  return {
    id: 'drill-armbar-reps',
    type: 'drill',
    name: 'Armbar reps',
    drillType: 'rep',
    focusArea: 'Submission entry',
    category: 'submissions',
    position: 'closed-guard',
    difficulty: 'fundamental',
    giNoGi: 'both',
    durationMinutes: 8,
    description: 'Repetition on the armbar entry.',
    steps: ['Break posture.', 'Swing the leg over.'],
    relatedMoves: ['armbar'],
    ...overrides,
  }
}

const never = (): boolean => false

describe('normalize', () => {
  it('lowercases and strips punctuation', () => {
    expect(normalize('De La Riva')).toBe('de la riva')
    expect(normalize('de-la-riva')).toBe('de la riva')
    expect(normalize('50/50 guard')).toBe('50 50 guard')
  })

  it('strips diacritics so unaccented queries match accented names', () => {
    expect(normalize('Mata Leão')).toBe('mata leao')
    expect(normalize('Ōuchi gari')).toBe('ouchi gari')
    expect(normalize('Mata Leão')).toBe(normalize('mata leao'))
  })

  it('collapses whitespace and trims', () => {
    expect(normalize('  half   guard  ')).toBe('half guard')
  })

  it('returns an empty string for punctuation-only input', () => {
    expect(normalize('!!!')).toBe('')
  })
})

describe('scoreItem', () => {
  it('returns 0 for an empty query', () => {
    expect(scoreItem(move(), '')).toBe(0)
    expect(scoreItem(move(), '   ')).toBe(0)
  })

  it('returns 0 when nothing matches', () => {
    expect(scoreItem(move(), 'berimbolo')).toBe(0)
  })

  it('ranks an exact name match above a prefix match', () => {
    const exact = scoreItem(move({ name: 'Armbar' }), 'armbar')
    const prefix = scoreItem(move({ name: 'Armbar from mount' }), 'armbar')
    expect(exact).toBeGreaterThan(prefix)
  })

  it('ranks a name match above a description-only match', () => {
    const byName = scoreItem(move({ name: 'Kimura' }), 'kimura')
    const byDescription = scoreItem(
      move({ name: 'Hip bump sweep', description: 'Pairs with the kimura.' }),
      'kimura',
    )
    expect(byName).toBeGreaterThan(byDescription)
  })

  it('matches aliases, including across diacritics', () => {
    const item = move({ name: 'Rear naked choke', aliases: ['Mata leão'] })
    expect(scoreItem(item, 'mata leao')).toBeGreaterThan(0)
  })

  it('does not read aliases off drills, which have none', () => {
    expect(scoreItem(drill({ name: 'Armbar reps' }), 'juji')).toBe(0)
  })

  it('matches facet fields like position and focus area', () => {
    expect(scoreItem(move({ position: 'half-guard' }), 'half guard')).toBeGreaterThan(0)
    expect(scoreItem(drill({ focusArea: 'Guard retention' }), 'retention')).toBeGreaterThan(0)
  })
})

describe('searchContent', () => {
  const items: ContentItem[] = [
    move({ id: 'armbar', name: 'Armbar' }),
    move({ id: 'armbar-from-mount', name: 'Armbar from mount' }),
    move({ id: 'kimura', name: 'Kimura' }),
    drill({ id: 'drill-armbar-reps', name: 'Armbar reps' }),
  ]

  it('returns everything name-sorted for an empty query', () => {
    const result = searchContent(items, '')
    expect(result).toHaveLength(4)
    expect(result.map((i) => i.name)).toEqual([
      'Armbar',
      'Armbar from mount',
      'Armbar reps',
      'Kimura',
    ])
  })

  it('puts the exact match first', () => {
    expect(searchContent(items, 'armbar')[0]?.id).toBe('armbar')
  })

  it('drops non-matching items', () => {
    expect(searchContent(items, 'kimura').map((i) => i.id)).toEqual(['kimura'])
  })

  it('does not mutate the input array', () => {
    const original = [...items]
    searchContent(items, '')
    expect(items).toEqual(original)
  })
})

describe('filters', () => {
  const f = (overrides: Partial<Filters> = {}): Filters => ({ ...emptyFilters(), ...overrides })

  it('passes everything when no filters are set', () => {
    expect(matchesFilters(move(), emptyFilters(), never)).toBe(true)
    expect(matchesFilters(drill(), emptyFilters(), never)).toBe(true)
  })

  it('filters by content type', () => {
    expect(matchesFilters(move(), f({ types: ['move'] }), never)).toBe(true)
    expect(matchesFilters(drill(), f({ types: ['move'] }), never)).toBe(false)
  })

  it('ORs within a group', () => {
    const filters = f({ categories: ['submissions', 'guard'] })
    expect(matchesFilters(move({ category: 'submissions' }), filters, never)).toBe(true)
    expect(matchesFilters(move({ category: 'guard' }), filters, never)).toBe(true)
    expect(matchesFilters(move({ category: 'passing' }), filters, never)).toBe(false)
  })

  it('ANDs across groups', () => {
    const filters = f({ categories: ['submissions'], difficulties: ['advanced'] })
    expect(matchesFilters(move({ category: 'submissions', difficulty: 'advanced' }), filters, never)).toBe(true)
    expect(matchesFilters(move({ category: 'submissions', difficulty: 'fundamental' }), filters, never)).toBe(false)
  })

  it('treats gi/no-gi "both" content as matching either filter', () => {
    const giOnly = f({ giNoGi: ['gi'] })
    expect(matchesFilters(move({ giNoGi: 'both' }), giOnly, never)).toBe(true)
    expect(matchesFilters(move({ giNoGi: 'gi' }), giOnly, never)).toBe(true)
    expect(matchesFilters(move({ giNoGi: 'no-gi' }), giOnly, never)).toBe(false)
  })

  it('hides drills when a move-type filter is active', () => {
    const filters = f({ moveTypes: ['submission'] })
    expect(matchesFilters(move({ moveType: 'submission' }), filters, never)).toBe(true)
    expect(matchesFilters(move({ moveType: 'sweep' }), filters, never)).toBe(false)
    expect(matchesFilters(drill(), filters, never)).toBe(false)
  })

  it('hides moves when a drill-type filter is active', () => {
    const filters = f({ drillTypes: ['rep'] })
    expect(matchesFilters(drill({ drillType: 'rep' }), filters, never)).toBe(true)
    expect(matchesFilters(drill({ drillType: 'flow' }), filters, never)).toBe(false)
    expect(matchesFilters(move(), filters, never)).toBe(false)
  })

  it('filters by favorites using the supplied predicate', () => {
    const filters = f({ favoritesOnly: true })
    const isFavorite = (item: ContentItem): boolean => item.id === 'armbar'
    expect(matchesFilters(move({ id: 'armbar' }), filters, isFavorite)).toBe(true)
    expect(matchesFilters(move({ id: 'kimura' }), filters, isFavorite)).toBe(false)
  })

  it('filters by position and difficulty', () => {
    expect(matchesFilters(move({ position: 'mount' }), f({ positions: ['mount'] }), never)).toBe(true)
    expect(matchesFilters(move({ position: 'mount' }), f({ positions: ['turtle'] }), never)).toBe(false)
    expect(matchesFilters(move({ difficulty: 'advanced' }), f({ difficulties: ['advanced'] }), never)).toBe(true)
  })

  it('applyFilters keeps only matching items', () => {
    const items: ContentItem[] = [move({ id: 'a', category: 'guard' }), move({ id: 'b', category: 'passing' })]
    expect(applyFilters(items, f({ categories: ['guard'] }), never).map((i) => i.id)).toEqual(['a'])
  })

  it('countActiveFilters counts every selection plus the favorites toggle', () => {
    expect(countActiveFilters(emptyFilters())).toBe(0)
    expect(countActiveFilters(f({ categories: ['guard', 'passing'], favoritesOnly: true }))).toBe(3)
  })
})

describe('filterAndSearch', () => {
  const items: ContentItem[] = [
    move({ id: 'armbar', name: 'Armbar', category: 'submissions' }),
    move({ id: 'armbar-guard', name: 'Armbar from guard', category: 'submissions' }),
    drill({ id: 'drill-armbar', name: 'Armbar reps', category: 'submissions' }),
    move({ id: 'torreando', name: 'Toreando pass', category: 'passing' }),
  ]

  it('applies filters and the query together', () => {
    const result = filterAndSearch(items, 'armbar', { ...emptyFilters(), types: ['move'] })
    expect(result.map((i) => i.id)).toEqual(['armbar', 'armbar-guard'])
  })

  it('returns the filtered set name-sorted when the query is empty', () => {
    const result = filterAndSearch(items, '', { ...emptyFilters(), categories: ['passing'] })
    expect(result.map((i) => i.id)).toEqual(['torreando'])
  })

  it('returns nothing when filters exclude everything', () => {
    expect(filterAndSearch(items, 'armbar', { ...emptyFilters(), categories: ['back'] })).toEqual([])
  })

  it('defaults the favorites predicate to false', () => {
    expect(filterAndSearch(items, '', { ...emptyFilters(), favoritesOnly: true })).toEqual([])
  })
})

describe('has video filter', () => {
  const video = { youtubeId: 'abcDEF12_-x', title: 'T', channelId: 'UCaaaaaaaaaaaaaaaaaaaaaa', kind: 'tutorial', gi: 'both', verifiedOn: '2026-12-06' } as const
  const on = { ...emptyFilters(), hasVideo: true }
  const never = (): boolean => false

  it('keeps only moves that have at least one video', () => {
    const base = move()
    expect(matchesFilters({ ...base, videos: [video] }, on, never)).toBe(true)
    expect(matchesFilters({ ...base, videos: [] }, on, never)).toBe(false)
    expect(matchesFilters(base, on, never)).toBe(false)
    expect(matchesFilters(base, emptyFilters(), never)).toBe(true)
  })

  it('counts as one active filter', () => {
    expect(countActiveFilters(on)).toBe(1)
  })
})
