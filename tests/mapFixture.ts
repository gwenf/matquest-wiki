import type { MapTrack } from '@/types/map'

export function track(from: string, move: string, to: string): MapTrack {
  return { id: `${from}>${move}`, move, from, to, routing: { mode: 'auto', a: [0, 0], b: [0, 0] } }
}

/**
 * A small map with the shapes that matter: two ways from standing to mount of
 * different lengths, a move ("kimura") that leaves three stations, an escape
 * going back up, and an island ("turtle") nothing leads to.
 */
export const TRACKS: MapTrack[] = [
  track('standing', 'guard-pull', 'closed-guard'),
  track('standing', 'double-leg', 'side-control'),
  track('closed-guard', 'scissor-sweep', 'mount'),
  track('closed-guard', 'kimura', 'kimura'),
  track('side-control', 'mount-transition', 'mount'),
  track('side-control', 'kimura', 'kimura'),
  track('side-control', 'to-north-south', 'north-south'),
  track('north-south', 'kimura', 'kimura'),
  track('mount', 'back-take', 'back-control'),
  track('mount', 'elbow-knee-escape', 'half-guard'),
  track('back-control', 'rear-naked-choke', 'rear-naked-choke'),
  track('turtle', 'seatbelt', 'back-control'),
]

export const ids = (steps: MapTrack[] | null): string[] | null => steps?.map((t) => t.id) ?? null
