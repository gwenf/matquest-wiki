/**
 * Folds data/map/*.draft.json into the live map sources so drafts can be
 * validated with the same rules as live data. Used only by
 * `npm run data:check:drafts`, which never writes src/data/.
 *
 * A draft station with no coordinates yet is parked in the middle of its row
 * so its tracks can still be checked; its id is returned in `unplaced`.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const isXY = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n))

export function loadMapDrafts(dir) {
  const read = (file, fallback) => {
    const path = join(dir, file)
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback
  }
  return {
    stations: read('stations.draft.json', []),
    tracks: read('tracks.draft.json', []),
    lines: read('lines.draft.json', []),
    layout: read('layout.draft.json', {}),
  }
}

export function mergeMapDrafts(src, drafts) {
  const layout = {
    ...src.layout,
    ...drafts.layout,
    bands: { ...src.layout?.bands, ...drafts.layout?.bands },
    stations: { ...src.layout?.stations, ...drafts.layout?.stations },
    tracks: { ...src.layout?.tracks, ...drafts.layout?.tracks },
  }
  const unplaced = []
  for (const s of drafts.stations ?? []) {
    if (isXY(layout.stations[s.id])) continue
    const band = layout.bands[s.zone]
    if (!isXY(band)) continue
    layout.stations[s.id] = [layout.width / 2, (band[0] + band[1]) / 2]
    unplaced.push(s.id)
  }
  return {
    src: {
      ...src,
      stations: [...(src.stations ?? []), ...(drafts.stations ?? [])],
      tracks: [...(src.tracks ?? []), ...(drafts.tracks ?? [])],
      lines: [...(src.lines ?? []), ...(drafts.lines ?? [])],
      layout,
    },
    unplaced,
    counts: { stations: drafts.stations?.length ?? 0, tracks: drafts.tracks?.length ?? 0, lines: drafts.lines?.length ?? 0 },
  }
}
