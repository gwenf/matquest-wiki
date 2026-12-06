import { describe, expect, it } from 'vitest'
import { findRoute } from '@/utils/route'
import { resolveLoose, resolveRoute, stationsOf, tracksFrom, tracksInto } from '@/utils/mapGraph'
import { moveVisible, passesDifficulty } from '@/utils/mapFilter'
import { TRACKS, ids, track } from './mapFixture'

describe('findRoute', () => {
  it('finds the route with the fewest moves', () => {
    expect(ids(findRoute(TRACKS, 'standing', 'mount'))).toEqual([
      'standing>guard-pull',
      'closed-guard>scissor-sweep',
    ])
    expect(findRoute(TRACKS, 'standing', 'rear-naked-choke')).toHaveLength(4)
  })

  it('prefers a direct track over a longer way round', () => {
    const tracks = [...TRACKS, track('standing', 'flying-armbar', 'mount')]
    expect(ids(findRoute(tracks, 'standing', 'mount'))).toEqual(['standing>flying-armbar'])
  })

  it('returns steps that connect end to end', () => {
    const route = findRoute(TRACKS, 'standing', 'rear-naked-choke') ?? []
    expect(route[0]?.from).toBe('standing')
    route.forEach((step, i) => {
      const next = route[i + 1]
      if (next) expect(next.from).toBe(step.to)
    })
    expect(route[route.length - 1]?.to).toBe('rear-naked-choke')
  })

  it('returns null when there is no route', () => {
    expect(findRoute(TRACKS, 'standing', 'turtle')).toBeNull()
    expect(findRoute(TRACKS, 'kimura', 'standing')).toBeNull()
    expect(findRoute(TRACKS, 'standing', 'not-a-station')).toBeNull()
  })

  it('returns an empty route when start equals finish', () => {
    expect(findRoute(TRACKS, 'mount', 'mount')).toEqual([])
  })

  it('respects the filter, taking a longer route when the short one is hidden', () => {
    const noGuardPull = findRoute(TRACKS, 'standing', 'mount', (t) => t.move !== 'guard-pull')
    expect(ids(noGuardPull)).toEqual(['standing>double-leg', 'side-control>mount-transition'])
  })

  it('returns null when the filter hides every way through', () => {
    expect(findRoute(TRACKS, 'standing', 'back-control', (t) => t.move !== 'back-take')).toBeNull()
  })

  it('follows tracks one way only', () => {
    expect(findRoute(TRACKS, 'closed-guard', 'standing')).toBeNull()
  })
})

describe('mapGraph', () => {
  it('resolves a reused move from the station the route has reached', () => {
    expect(ids(resolveRoute(TRACKS, 'standing', ['double-leg', 'to-north-south', 'kimura']))).toEqual([
      'standing>double-leg',
      'side-control>to-north-south',
      'north-south>kimura',
    ])
    expect(ids(resolveRoute(TRACKS, 'closed-guard', ['kimura']))).toEqual(['closed-guard>kimura'])
  })

  it('rejects a step that does not leave the current station', () => {
    expect(resolveRoute(TRACKS, 'standing', ['guard-pull', 'back-take'])).toBeNull()
    expect(resolveRoute(TRACKS, 'mount', ['guard-pull'])).toBeNull()
  })

  it('loose resolution drops a missing move and keeps the rest', () => {
    const loose = resolveLoose(TRACKS, 'standing', ['guard-pull', 'deleted-move', 'scissor-sweep', 'back-take'])
    expect(loose.dropped).toBe(1)
    expect(ids(loose.steps)).toEqual(['standing>guard-pull', 'closed-guard>scissor-sweep', 'mount>back-take'])
  })

  it('loose resolution survives a gap, an unknown start and an empty route', () => {
    const gap = resolveLoose(TRACKS, 'standing', ['guard-pull', 'gone', 'rear-naked-choke'])
    expect(ids(gap.steps)).toEqual(['standing>guard-pull', 'back-control>rear-naked-choke'])
    expect(resolveLoose(TRACKS, 'nowhere', ['gone']).steps).toEqual([])
    expect(resolveLoose(TRACKS, 'standing', [])).toEqual({ steps: [], dropped: 0 })
  })

  it('lists the tracks at a station', () => {
    expect(tracksFrom(TRACKS, 'mount').map((t) => t.move)).toEqual(['back-take', 'elbow-knee-escape'])
    expect(tracksInto(TRACKS, 'kimura')).toHaveLength(3)
    expect([...stationsOf(TRACKS.slice(0, 2))].sort()).toEqual(['closed-guard', 'side-control', 'standing'])
  })
})

describe('map filters', () => {
  it('hides moves above the chosen level', () => {
    expect(passesDifficulty('fundamental', 'fundamental')).toBe(true)
    expect(passesDifficulty('fundamental', 'intermediate')).toBe(false)
    expect(passesDifficulty('intermediate', 'advanced')).toBe(false)
    expect(passesDifficulty('advanced', 'advanced')).toBe(true)
  })

  it('lets "both" pass either gi choice, and hides the opposite one', () => {
    const base = { maxDifficulty: 'advanced' as const }
    expect(moveVisible({ difficulty: 'fundamental', giNoGi: 'both' }, { ...base, gi: 'gi' })).toBe(true)
    expect(moveVisible({ difficulty: 'fundamental', giNoGi: 'both' }, { ...base, gi: 'no-gi' })).toBe(true)
    expect(moveVisible({ difficulty: 'fundamental', giNoGi: 'gi' }, { ...base, gi: 'no-gi' })).toBe(false)
    expect(moveVisible({ difficulty: 'fundamental', giNoGi: 'no-gi' }, { ...base, gi: 'all' })).toBe(true)
  })

  it('applies both filters together', () => {
    const filters = { maxDifficulty: 'fundamental' as const, gi: 'gi' as const }
    expect(moveVisible({ difficulty: 'intermediate', giNoGi: 'gi' }, filters)).toBe(false)
    expect(moveVisible({ difficulty: 'fundamental', giNoGi: 'gi' }, filters)).toBe(true)
  })
})
