/**
 * Route finding over the map: the fewest moves from one station to another.
 * Breadth-first, so the first time the finish is reached is a shortest route.
 */
import type { MapTrack } from '@/types/map'

/**
 * @param allowed the active filters, as a predicate over tracks
 * @returns the tracks to follow in order; `[]` when start and finish are the
 *          same station; `null` when no allowed route exists
 */
export function findRoute(
  tracks: MapTrack[],
  start: string,
  finish: string,
  allowed: (track: MapTrack) => boolean = () => true,
): MapTrack[] | null {
  if (start === finish) return []

  const usable = tracks.filter(allowed)
  /** The track that first reached each station. */
  const reachedBy = new Map<string, MapTrack>()
  const visited = new Set<string>([start])
  const queue: string[] = [start]

  for (let head = 0; head < queue.length; head++) {
    const at = queue[head]
    if (at === undefined) break
    if (at === finish) break
    for (const track of usable) {
      if (track.from !== at || visited.has(track.to)) continue
      visited.add(track.to)
      reachedBy.set(track.to, track)
      queue.push(track.to)
    }
  }

  if (!reachedBy.has(finish)) return null

  const path: MapTrack[] = []
  let at = finish
  while (at !== start) {
    const track = reachedBy.get(at)
    if (!track) return null
    path.unshift(track)
    at = track.from
  }
  return path
}
