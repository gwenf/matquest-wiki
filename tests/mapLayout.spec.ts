import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TRACK_WIDTH,
  ESCAPE_TRACK_WIDTH,
  pathD,
  stationWidth,
  successRate,
  trackPoints,
  trackWidth,
} from '@/utils/mapLayout'
import type { TrackMode, TrackRouting, XY } from '@/types/map'

const routing = (mode: TrackMode = 'auto', a: XY = [0, 0], b: XY = [0, 0]): TrackRouting => ({ mode, a, b })

/** Every segment must be horizontal, vertical or exactly 45 degrees. */
function expectOctilinear(points: XY[]): void {
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1]
    const q = points[i]
    if (!p || !q) continue
    const dx = Math.abs(q[0] - p[0])
    const dy = Math.abs(q[1] - p[1])
    expect(dx === 0 || dy === 0 || dx === dy).toBe(true)
  }
}

describe('trackPoints', () => {
  const cases: Array<[XY, XY]> = [
    [[500, 70], [220, 190]],
    [[220, 190], [330, 400]],
    [[800, 190], [620, 400]],
    [[330, 400], [800, 190]],
    [[100, 100], [400, 100]],
    [[100, 100], [100, 400]],
    [[100, 100], [300, 300]],
    [[900, 580], [880, 700]],
  ]

  it.each(['auto', 'dv', 'vd'] as const)('%s mode only runs horizontal, vertical or at 45 degrees', (mode) => {
    for (const [from, to] of cases) expectOctilinear(trackPoints(from, to, routing(mode)))
  })

  it('starts and ends on the station centers', () => {
    const points = trackPoints([500, 70], [220, 190], routing())
    expect(points[0]).toEqual([500, 70])
    expect(points[points.length - 1]).toEqual([220, 190])
  })

  it('applies the start and end offsets', () => {
    const points = trackPoints([220, 190], [330, 700], routing('vd', [-10, 0], [0, 0]))
    expect(points[0]).toEqual([210, 190])
    expect(points[points.length - 1]).toEqual([330, 700])
    expectOctilinear(points)
  })

  it('auto mode splits the straight run evenly around the diagonal', () => {
    expect(trackPoints([0, 0], [100, 300], routing())).toEqual([[0, 0], [0, 100], [100, 200], [100, 300]])
    expect(trackPoints([0, 0], [300, 100], routing())).toEqual([[0, 0], [100, 0], [200, 100], [300, 100]])
  })

  it('dv runs the diagonal first, vd runs it last', () => {
    expect(trackPoints([0, 0], [100, 300], routing('dv'))).toEqual([[0, 0], [100, 100], [100, 300]])
    expect(trackPoints([0, 0], [100, 300], routing('vd'))).toEqual([[0, 0], [0, 200], [100, 300]])
  })

  it('collapses a straight track to two points', () => {
    expect(trackPoints([100, 100], [400, 100], routing())).toEqual([[100, 100], [400, 100]])
    expect(trackPoints([100, 100], [300, 300], routing('dv'))).toEqual([[100, 100], [300, 300]])
  })
})

describe('pathD', () => {
  it('draws a straight track as one line', () => {
    expect(pathD([[0, 0], [100, 0]])).toBe('M0,0 L100,0')
  })

  it('rounds each interior corner with a curve through it', () => {
    const d = pathD([[0, 0], [0, 100], [100, 200]], 16)
    expect(d.startsWith('M0,0 L0,84 Q0,100 ')).toBe(true)
    expect(d.endsWith(' L100,200')).toBe(true)
    expect(d.match(/Q/g)).toHaveLength(1)
  })

  it('shrinks the radius on short segments instead of overshooting', () => {
    expect(pathD([[0, 0], [0, 10], [100, 10]], 16)).toBe('M0,0 L0,5 Q0,10 5,10 L100,10')
  })

  it('handles empty and single-point input', () => {
    expect(pathD([])).toBe('')
    expect(pathD([[5, 5]])).toBe('M5,5')
  })
})

describe('trackWidth', () => {
  it('uses the default width when there are no stats', () => {
    expect(trackWidth(undefined, 0, false)).toBe(DEFAULT_TRACK_WIDTH)
    expect(trackWidth(undefined, 200, false)).toBe(DEFAULT_TRACK_WIDTH)
  })

  it('keeps escapes thin whatever the stats say', () => {
    expect(trackWidth({ attempts: 500, successes: 100 }, 500, true)).toBe(ESCAPE_TRACK_WIDTH)
  })

  it('scales with attempts, between a floor and a ceiling', () => {
    const busy = trackWidth({ attempts: 200, successes: 50 }, 200, false)
    const quiet = trackWidth({ attempts: 20, successes: 5 }, 200, false)
    expect(busy).toBe(11)
    expect(quiet).toBeGreaterThanOrEqual(3)
    expect(quiet).toBeLessThan(busy)
  })

  it('derives the success rate rather than storing it', () => {
    expect(successRate({ attempts: 40, successes: 10 })).toBe(0.25)
    expect(successRate({ attempts: 0, successes: 0 })).toBeNull()
    expect(successRate(undefined)).toBeNull()
  })
})

describe('stationWidth', () => {
  it('grows with the label', () => {
    expect(stationWidth('Rear naked choke')).toBeGreaterThan(stationWidth('Mount'))
  })
})
