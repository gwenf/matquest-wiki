import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ROUTE_NAME,
  MAX_ROUTE_MOVES,
  buildRouteLink,
  buildRouteQuery,
  cleanRouteName,
  parseRouteLink,
} from '@/utils/routeLink'
import { TRACKS, ids, track } from './mapFixture'
import type { RouteRef } from '@/types/map'

/** Parses a query string the way the browser and the router would. */
const parse = (query: string, tracks = TRACKS) =>
  parseRouteLink(Object.fromEntries(new URLSearchParams(query)), tracks)

const A_GAME: RouteRef = {
  name: "Gwen's A Game",
  start: 'standing',
  moves: ['guard-pull', 'scissor-sweep', 'back-take', 'rear-naked-choke'],
}

describe('route links', () => {
  it('round-trips a route through a link', () => {
    const link = buildRouteLink('https://example.test/matquest-wiki/', A_GAME)
    expect(link.startsWith('https://example.test/matquest-wiki/tabs/map?start=standing&route=guard-pull,')).toBe(true)
    const parsed = parse(new URL(link).search)
    expect(parsed).toMatchObject({ status: 'ok', name: "Gwen's A Game", start: 'standing' })
    if (parsed.status === 'ok') expect(parsed.steps.map((t) => t.move)).toEqual(A_GAME.moves)
  })

  it('adds the missing slash to a base path', () => {
    expect(buildRouteLink('https://example.test', A_GAME)).toContain('example.test/tabs/map?')
  })

  it('resolves a reused move from the start station', () => {
    const parsed = parse('start=side-control&route=kimura')
    expect(parsed.status === 'ok' && ids(parsed.steps)).toEqual(['side-control>kimura'])
    const other = parse('start=north-south&route=kimura')
    expect(other.status === 'ok' && ids(other.steps)).toEqual(['north-south>kimura'])
  })

  it('drops unknown move ids and keeps a route that still connects', () => {
    const parsed = parse('start=standing&route=guard-pull,not-a-move,scissor-sweep,<script>')
    expect(parsed.status === 'ok' && parsed.steps.map((t) => t.move)).toEqual(['guard-pull', 'scissor-sweep'])
  })

  it('rejects a route that does not connect end to end', () => {
    expect(parse('start=standing&route=guard-pull,back-take').status).toBe('broken')
    expect(parse('start=standing&route=guard-pull,gone,back-take').status).toBe('broken')
  })

  it('rejects a first step that does not leave the start station', () => {
    expect(parse('start=mount&route=guard-pull').status).toBe('broken')
  })

  it('rejects a missing or unknown start', () => {
    expect(parse('route=guard-pull,scissor-sweep').status).toBe('broken')
    expect(parse('start=&route=guard-pull').status).toBe('broken')
    expect(parse('start=atlantis&route=guard-pull').status).toBe('broken')
    expect(parse('start=__proto__&route=guard-pull').status).toBe('broken')
  })

  it('treats empty or missing route params as broken, and no params as absent', () => {
    expect(parse('').status).toBe('absent')
    expect(parse('name=Just+a+name').status).toBe('absent')
    expect(parse('move=kimura').status).toBe('absent')
    expect(parse('start=standing').status).toBe('broken')
    expect(parse('start=standing&route=').status).toBe('broken')
    expect(parse('start=standing&route=,,,').status).toBe('broken')
    expect(parse('start=standing&route=nothing,real').status).toBe('broken')
  })

  it('caps the route at 30 moves', () => {
    const loop = [track('a', 'go', 'b'), track('b', 'back', 'a')]
    const moves = Array.from({ length: 80 }, (_, i) => (i % 2 === 0 ? 'go' : 'back'))
    const parsed = parse(`start=a&route=${moves.join(',')}`, loop)
    expect(parsed.status === 'ok' && parsed.steps.length).toBe(MAX_ROUTE_MOVES)
    expect(buildRouteQuery({ name: 'Loop', start: 'a', moves }).split('route=')[1]?.split('&')[0]?.split(','))
      .toHaveLength(MAX_ROUTE_MOVES)
  })

  it('accepts the array and null shapes a router query can take', () => {
    const parsed = parseRouteLink({ start: ['standing', 'mount'], route: ['guard-pull'], name: null }, TRACKS)
    expect(parsed).toMatchObject({ status: 'ok', start: 'standing', name: DEFAULT_ROUTE_NAME })
    expect(parseRouteLink({ start: 7, route: {} }, TRACKS).status).toBe('absent')
  })
})

describe('route names', () => {
  it('trims the name to 40 characters', () => {
    const parsed = parse(`start=standing&route=guard-pull&name=${'x'.repeat(200)}`)
    expect(parsed.status === 'ok' && parsed.name).toHaveLength(40)
  })

  it('falls back to a default when the name is missing or blank', () => {
    expect(parse('start=standing&route=guard-pull')).toMatchObject({ name: DEFAULT_ROUTE_NAME })
    expect(parse('start=standing&route=guard-pull&name=%20%20')).toMatchObject({ name: DEFAULT_ROUTE_NAME })
  })

  it('round-trips odd characters and emoji', () => {
    for (const name of ['Jiu-jitsu & "wrestling" <b>', 'São Paulo 柔術 #1?', 'Back attack 🥋🔥', 'a=b&c=d/e+f%20']) {
      const query = buildRouteQuery({ ...A_GAME, name })
      expect(parse(query)).toMatchObject({ status: 'ok', name })
    }
  })

  it('keeps markup as plain text rather than stripping or interpreting it', () => {
    const parsed = parse(`start=standing&route=guard-pull&name=${encodeURIComponent('<img src=x onerror=1>')}`)
    expect(parsed).toMatchObject({ name: '<img src=x onerror=1>' })
  })

  it('does not cut an emoji in half at the limit', () => {
    const name = cleanRouteName('🥋'.repeat(60))
    expect(Array.from(name)).toHaveLength(40)
    expect(name).toBe('🥋'.repeat(40))
  })

  it('flattens control characters and newlines to single spaces', () => {
    const messy = `My${String.fromCharCode(10)}route${String.fromCharCode(0)}${String.fromCharCode(9)} here${String.fromCharCode(0x202e)}`
    expect(cleanRouteName(messy)).toBe('My route here')
  })
})
