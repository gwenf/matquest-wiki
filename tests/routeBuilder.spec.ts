import { describe, expect, it } from 'vitest'
import {
  addMove, addPath, builderFrom, canUndo, choicesFrom, clear, emptyBuilder, endOf, hiddenSteps, isFinished,
  pathTo, setStart, stepsOf, stopsOf, truncate, undo,
} from '@/utils/routeBuilder'
import { MAX_ROUTE_MOVES } from '@/utils/routeLink'
import { TRACKS, ids, track } from './mapFixture'

const from = (start: string, ...moves: string[]) => builderFrom(TRACKS, start, moves)

describe('route builder', () => {
  it('starts empty, then from a station that has moves leaving it', () => {
    const b = setStart(emptyBuilder(), TRACKS, 'standing')
    expect(b.state).toEqual({ start: 'standing', moveIds: [] })
    expect(stopsOf(b.state, TRACKS)).toEqual(['standing'])
    expect(setStart(emptyBuilder(), TRACKS, 'kimura').state.start).toBeNull()
    expect(setStart(emptyBuilder(), TRACKS, 'nowhere').state.start).toBeNull()
  })

  it('adds a move that leaves the end of the route', () => {
    const b = addMove(from('standing'), TRACKS, 'guard-pull')
    expect(b.state.moveIds).toEqual(['guard-pull'])
    expect(endOf(b.state, TRACKS)).toBe('closed-guard')
    expect(ids(stepsOf(b.state, TRACKS))).toEqual(['standing>guard-pull'])
  })

  it('ignores a move that does not leave the end of the route', () => {
    const b = from('standing')
    expect(addMove(b, TRACKS, 'scissor-sweep')).toBe(b)
    expect(addMove(b, TRACKS, 'no-such-move')).toBe(b)
  })

  it('offers each station one move away, with every move that goes there', () => {
    const tracks = [...TRACKS, track('closed-guard', 'hip-bump-sweep', 'mount')]
    const choices = choicesFrom(from('standing', 'guard-pull').state, tracks)
    expect([...choices.keys()].sort()).toEqual(['kimura', 'mount'])
    expect(choices.get('mount')?.map((t) => t.move)).toEqual(['scissor-sweep', 'hip-bump-sweep'])
    expect(choices.get('kimura')).toHaveLength(1)
  })

  it('offers only moves the filters allow', () => {
    const noKimura = (t: { move: string }): boolean => t.move !== 'kimura'
    expect([...choicesFrom(from('standing', 'guard-pull').state, TRACKS, noKimura).keys()]).toEqual(['mount'])
  })

  it('auto-fills the shortest path to a station further away, as one undo step', () => {
    const b = from('standing')
    const path = pathTo(b.state, TRACKS, 'back-control')
    expect(ids(path)).toEqual(['standing>guard-pull', 'closed-guard>scissor-sweep', 'mount>back-take'])
    const added = addPath(b, TRACKS, (path ?? []).map((t) => t.move))
    expect(endOf(added.state, TRACKS)).toBe('back-control')
    expect(undo(added).state.moveIds).toEqual([])
  })

  it('finds no path to an unreachable station, to itself, or through filtered moves', () => {
    const b = from('standing', 'guard-pull')
    expect(pathTo(b.state, TRACKS, 'turtle')).toBeNull()
    expect(pathTo(b.state, TRACKS, 'closed-guard')).toBeNull()
    expect(pathTo(b.state, TRACKS, 'back-control', (t) => t.move !== 'scissor-sweep')).toBeNull()
  })

  it('adds a path all or nothing', () => {
    const b = from('standing')
    expect(addPath(b, TRACKS, ['guard-pull', 'back-take'])).toBe(b)
  })

  it('cuts the route back to a stop, and undo restores it', () => {
    const b = from('standing', 'guard-pull', 'scissor-sweep', 'back-take')
    const cut = truncate(b, 1)
    expect(stopsOf(cut.state, TRACKS)).toEqual(['standing', 'closed-guard'])
    expect(truncate(b, 0).state).toEqual({ start: 'standing', moveIds: [] })
    expect(truncate(b, 3)).toBe(b)
    expect(undo(cut).state.moveIds).toEqual(['guard-pull', 'scissor-sweep', 'back-take'])
  })

  it('undoes add, clear and set start, and stops at the beginning', () => {
    let b = setStart(emptyBuilder(), TRACKS, 'standing')
    b = addMove(b, TRACKS, 'guard-pull')
    b = clear(b)
    expect(b.state.start).toBeNull()
    b = undo(b)
    expect(b.state.moveIds).toEqual(['guard-pull'])
    b = undo(undo(b))
    expect(b.state.start).toBeNull()
    expect(canUndo(b)).toBe(false)
    expect(undo(b)).toBe(b)
  })

  it('is finished at a submission, where nothing leaves, and offers nothing more', () => {
    const open = from('standing', 'guard-pull')
    expect(isFinished(open.state, TRACKS)).toBe(false)
    const done = addMove(open, TRACKS, 'kimura')
    expect(isFinished(done.state, TRACKS)).toBe(true)
    expect(choicesFrom(done.state, TRACKS).size).toBe(0)
    expect(isFinished(undo(done).state, TRACKS)).toBe(false)
  })

  it('marks steps the filters would hide without deleting them', () => {
    const b = from('standing', 'guard-pull', 'scissor-sweep')
    const hidden = hiddenSteps(b.state, TRACKS, (t) => t.move !== 'scissor-sweep')
    expect([...hidden]).toEqual(['closed-guard>scissor-sweep'])
    expect(b.state.moveIds).toEqual(['guard-pull', 'scissor-sweep'])
  })

  it('stops at the move cap', () => {
    const loop = [track('a', 'go', 'b'), track('b', 'back', 'a')]
    let b = builderFrom(loop, 'a', [])
    for (let i = 0; i < MAX_ROUTE_MOVES + 5; i++) b = addMove(b, loop, i % 2 === 0 ? 'go' : 'back')
    expect(b.state.moveIds).toHaveLength(MAX_ROUTE_MOVES)
    expect(choicesFrom(b.state, loop).size).toBe(0)
    expect(pathTo(b.state, loop, 'b')).toBeNull()
  })

  it('opens a stale route as far as it still connects', () => {
    expect(from('standing', 'guard-pull', 'gone', 'back-take').state.moveIds).toEqual(['guard-pull'])
    expect(builderFrom(TRACKS, 'atlantis', ['guard-pull']).state.start).toBeNull()
    expect(builderFrom(TRACKS, null, []).state.start).toBeNull()
  })
})
