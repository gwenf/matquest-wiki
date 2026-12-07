import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadMapSources, validateMap, type MapSources } from '../scripts/build-map.mjs'
import { isContentFile } from '../scripts/content-files.mjs'
import { loadMapDrafts, mergeMapDrafts } from '../scripts/map-drafts.mjs'
import { MAP_LINE_COLORS, MAP_ZONES, POSITIONS } from '@/types/content'
import movesJson from '@/data/moves.json'

const T = { position: POSITIONS, zone: MAP_ZONES, lineColor: MAP_LINE_COLORS }
const ROOT = join(__dirname, '..')

const MOVES = [
  { id: 'guard-pull', moveType: 'transition' },
  { id: 'scissor-sweep', moveType: 'sweep' },
  { id: 'kimura', moveType: 'submission' },
]

/** A minimal valid map. Each test breaks exactly one thing. */
const valid = (): Required<MapSources> & { layout: Record<string, any> } => ({
  stations: [
    { id: 'standing', zone: 'standing', position: 'standing' },
    { id: 'closed-guard', zone: 'guard', position: 'closed-guard' },
    { id: 'mount', zone: 'top', position: 'mount' },
    { id: 'kimura', zone: 'submissions' },
  ],
  tracks: [
    { move: 'guard-pull', from: 'standing', to: 'closed-guard' },
    { move: 'scissor-sweep', from: 'closed-guard', to: 'mount' },
    { move: 'kimura', from: 'closed-guard', to: 'kimura' },
  ],
  lines: [{ id: 'a-line', name: 'A line', color: 'blue', start: 'standing', moves: ['guard-pull', 'scissor-sweep'] }],
  layout: {
    width: 1000,
    height: 770,
    bands: { standing: [0, 128], guard: [128, 290], top: [290, 640], submissions: [640, 770] },
    stations: { standing: [500, 70], 'closed-guard': [220, 190], mount: [330, 400], kimura: [640, 700] },
    tracks: { 'closed-guard>kimura': { mode: 'dv', offset: [20, 0] } },
  },
  stats: {},
  exampleRoute: null,
})

const errorsOf = (src: MapSources): string[] => validateMap(src, MOVES, T).errors
const broken = (mutate: (src: ReturnType<typeof valid>) => void): string => {
  const src = valid()
  mutate(src)
  return errorsOf(src).join('\n')
}

describe('map validation', () => {
  it('accepts a valid map and merges layout into it', () => {
    const { errors, map } = validateMap(valid(), MOVES, T)
    expect(errors).toEqual([])
    expect(map).toMatchObject({
      stations: [{ id: 'standing', x: 500, y: 70 }, {}, {}, { id: 'kimura', zone: 'submissions' }],
      tracks: [{ id: 'standing>guard-pull', routing: { mode: 'auto', a: [0, 0], b: [0, 0] } }, {}, { routing: { mode: 'dv', a: [20, 0], b: [20, 0] } }],
      stats: {},
      exampleRoute: null,
    })
  })

  it('fails on a station with an unknown position', () => {
    expect(broken((s) => { s.stations[2] = { id: 'mount', zone: 'top', position: 'crab-ride' } })).toMatch(/unknown position "crab-ride"/)
    expect(broken((s) => { s.stations[2] = { id: 'mount', zone: 'top' } })).toMatch(/unknown position/)
  })

  it('fails on an unknown zone', () => {
    expect(broken((s) => { s.stations[0] = { id: 'standing', zone: 'lobby', position: 'standing' } })).toMatch(/zone="lobby"/)
  })

  it('fails on a submission station that is not a submission move', () => {
    expect(broken((s) => { s.stations[3] = { id: 'guard-pull', zone: 'submissions' } })).toMatch(/must be the id of a submission move/)
  })

  it('fails on a station with no coordinates', () => {
    expect(broken((s) => { delete s.layout.stations.mount })).toMatch(/"mount" has no coordinates/)
  })

  it('fails on a station outside its row', () => {
    expect(broken((s) => { s.layout.stations.mount = [330, 50] })).toMatch(/outside its "top" row/)
  })

  it('fails on a duplicate station id', () => {
    expect(broken((s) => { s.stations.push({ id: 'mount', zone: 'top', position: 'mount' }) })).toMatch(/duplicate station id "mount"/)
  })

  it('fails on a track pointing to a move that does not exist', () => {
    expect(broken((s) => { s.tracks[0] = { move: 'flying-gogoplata', from: 'standing', to: 'closed-guard' } })).toMatch(/move "flying-gogoplata" does not exist/)
  })

  it('fails on a track pointing to an unknown station', () => {
    expect(broken((s) => { s.tracks[1] = { move: 'scissor-sweep', from: 'closed-guard', to: 'the-moon' } })).toMatch(/unknown station "the-moon"/)
  })

  it('fails when a move is used twice from the same station', () => {
    expect(broken((s) => { s.tracks.push({ move: 'kimura', from: 'closed-guard', to: 'mount' }) })).toMatch(/"kimura" is used twice from station "closed-guard"/)
  })

  it('allows a move to leave two different stations', () => {
    expect(broken((s) => { s.tracks.push({ move: 'kimura', from: 'mount', to: 'kimura' }) })).toBe('')
  })

  it('fails on a line pointing to a move that does not exist or is off the map', () => {
    expect(broken((s) => { s.lines[0] = { id: 'a-line', name: 'A', color: 'blue', start: 'standing', moves: ['guard-pull', 'ghost'] } })).toMatch(/move "ghost" is not on the map/)
  })

  it('fails on a line that does not connect, a duplicate line id and an unknown color', () => {
    expect(broken((s) => { s.lines[0] = { id: 'a-line', name: 'A', color: 'blue', start: 'mount', moves: ['guard-pull'] } })).toMatch(/step 1 .* does not leave/)
    expect(broken((s) => { s.lines.push(s.lines[0]) })).toMatch(/duplicate line id "a-line"/)
    expect(broken((s) => { s.lines[0] = { id: 'a-line', name: 'A', color: '#E67E22', start: 'standing', moves: ['guard-pull'] } })).toMatch(/not a map line color/)
  })

  it('fails on stale layout hints and bad stats', () => {
    expect(broken((s) => { s.layout.tracks['mount>nothing'] = { mode: 'dv' } })).toMatch(/unknown track "mount>nothing"/)
    expect(broken((s) => { s.layout.tracks['closed-guard>kimura'] = { mode: 'zigzag' } })).toMatch(/unknown mode "zigzag"/)
    expect(broken((s) => { s.stats = { kimura: { attempts: 3, successes: 9 } } })).toMatch(/attempts >= successes/)
    expect(broken((s) => { s.stats = { ghost: { attempts: 3, successes: 1 } } })).toMatch(/not on the map/)
  })

  it('validates the example route like a line', () => {
    expect(broken((s) => { s.exampleRoute = { name: 'Eg', start: 'standing', moves: ['scissor-sweep'] } })).toMatch(/example-route.*does not leave/)
    expect(broken((s) => { s.exampleRoute = { name: 'Eg', start: 'standing', moves: ['guard-pull', 'kimura'] } })).toBe('')
  })

  it('reports every problem rather than stopping at the first', () => {
    const errors = errorsOf({ ...valid(), stations: [{ id: 'x', zone: 'nope' }], tracks: [{ move: 'ghost', from: 'x', to: 'y' }] })
    expect(errors.length).toBeGreaterThan(3)
  })
})

describe('the real map data', () => {
  it('validates against the bundled moves and the taxonomy in content.ts', () => {
    const { errors } = validateMap(loadMapSources(join(ROOT, 'data', 'map')), movesJson, T)
    expect(errors).toEqual([])
  })

  it('build-data.mjs mirrors the map taxonomy', () => {
    const source = readFileSync(join(ROOT, 'scripts', 'build-data.mjs'), 'utf8')
    expect(source).toContain(`zone: [${MAP_ZONES.map((z) => `'${z}'`).join(', ')}]`)
    expect(source).toContain(`lineColor: [${MAP_LINE_COLORS.map((c) => `'${c}'`).join(', ')}]`)
  })
})

describe('draft content', () => {
  it('skips *.draft.json and keeps ordinary json', () => {
    expect(isContentFile('guard.json')).toBe(true)
    expect(isContentFile('map-transitions.draft.json')).toBe(false)
    expect(isContentFile('draft.json')).toBe(true)
    expect(isContentFile('notes.md')).toBe(false)
  })

  it('never lets a draft move into src/data/moves.json', () => {
    const dir = join(ROOT, 'data', 'moves')
    const bundled = new Set(movesJson.map((m) => m.id))
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.draft.json'))) {
      const drafts = JSON.parse(readFileSync(join(dir, file), 'utf8')) as Array<{ id: string }>
      for (const draft of drafts) expect(bundled.has(draft.id), `${draft.id} from ${file} is bundled`).toBe(false)
    }
  })

  it('never lets a draft track or station into src/data/map.json', () => {
    const drafts = loadMapDrafts(join(ROOT, 'data', 'map'))
    const live = loadMapSources(join(ROOT, 'data', 'map'))
    const key = (t: unknown): string => JSON.stringify(t)
    const liveTracks = new Set(live.tracks.map(key))
    for (const t of drafts.tracks) expect(liveTracks.has(key(t)), `${key(t)} is both draft and live`).toBe(false)
    expect(live.tracks.length + drafts.tracks.length).toBe(mergeMapDrafts(live, drafts).src.tracks.length)
  })

  it('parks an unplaced draft station in its row and reports it', () => {
    const src = valid()
    const { src: merged, unplaced } = mergeMapDrafts(src, {
      stations: [{ id: 'scissor-sweep', zone: 'top', position: 'mount' }],
      tracks: [{ move: 'guard-pull', from: 'mount', to: 'scissor-sweep' }],
    })
    expect(unplaced).toEqual(['scissor-sweep'])
    expect(validateMap(merged, MOVES, T).errors).toEqual([])
    expect(src.tracks).toHaveLength(3)
  })
})
