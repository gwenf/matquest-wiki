/**
 * Validates the transit map sources in data/map/ and merges them into the
 * shape the app bundles as src/data/map.json.
 *
 * Pure: `validateMap` takes parsed sources and returns `{ errors, map }`, so
 * the tests can feed it broken input without touching the disk.
 * `loadMapSources` is the only part that reads files.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const MODES = ['auto', 'dv', 'vd']
const isXY = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n))
const isCount = (n) => Number.isInteger(n) && n >= 0

export const trackKey = (from, move) => `${from}>${move}`

export function loadMapSources(dir) {
  const read = (file, fallback) => {
    const path = join(dir, file)
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback
  }
  return {
    stations: read('stations.json', []),
    tracks: read('tracks.json', []),
    lines: read('lines.json', []),
    layout: read('layout.json', {}),
    stats: read('stats.json', {}),
    exampleRoute: read('example-route.json', null),
  }
}

/** Walks `moves` from `start`; returns the first step that does not connect, or -1. */
function firstBreak(tracks, start, moves) {
  let at = start
  for (let i = 0; i < moves.length; i++) {
    const t = tracks.find((x) => x.from === at && x.move === moves[i])
    if (!t) return i
    at = t.to
  }
  return -1
}

function checkStations(src, moveById, T, err) {
  const ids = new Set()
  const bands = src.layout.bands ?? {}
  const out = []
  for (const [i, s] of (src.stations ?? []).entries()) {
    const where = `map/stations.json[${i}]`
    if (typeof s.id !== 'string' || !SLUG.test(s.id)) { err(where, `bad id ${JSON.stringify(s.id)}`); continue }
    if (ids.has(s.id)) err(where, `duplicate station id "${s.id}"`)
    ids.add(s.id)
    if (!T.zone.includes(s.zone)) err(where, `zone=${JSON.stringify(s.zone)} not in taxonomy`)
    if (s.zone === 'submissions') {
      if (moveById.get(s.id)?.moveType !== 'submission') err(where, `submission station "${s.id}" must be the id of a submission move`)
    } else if (!T.position.includes(s.position)) {
      err(where, `station "${s.id}" has unknown position ${JSON.stringify(s.position)}`)
    }
    const xy = src.layout.stations?.[s.id]
    if (!isXY(xy)) { err(where, `station "${s.id}" has no coordinates in layout.json`); continue }
    const band = bands[s.zone]
    if (band && (xy[1] < band[0] || xy[1] > band[1])) err(where, `station "${s.id}" sits outside its "${s.zone}" row`)
    out.push({ id: s.id, zone: s.zone, ...(s.position ? { position: s.position } : {}), x: xy[0], y: xy[1] })
  }
  for (const id of Object.keys(src.layout.stations ?? {})) {
    if (!ids.has(id)) err('map/layout.json', `coordinates for unknown station "${id}"`)
  }
  return { stations: out, ids }
}

function checkTracks(src, stationIds, moveById, err) {
  const keys = new Set()
  const out = []
  for (const [i, t] of (src.tracks ?? []).entries()) {
    const where = `map/tracks[${i}] ${t.from}>${t.move}`
    if (!moveById.has(t.move)) err(where, `move "${t.move}" does not exist`)
    for (const end of ['from', 'to']) {
      if (!stationIds.has(t[end])) err(where, `${end} -> unknown station "${t[end]}"`)
    }
    if (t.from === t.to) err(where, 'a track cannot start and end at the same station')
    const key = trackKey(t.from, t.move)
    if (keys.has(key)) err(where, `move "${t.move}" is used twice from station "${t.from}"`)
    keys.add(key)
    const hint = src.layout.tracks?.[key] ?? {}
    const mode = hint.mode ?? 'auto'
    const offset = hint.offset ?? [0, 0]
    const a = hint.start ?? offset
    const b = hint.end ?? offset
    if (!MODES.includes(mode)) err('map/layout.json', `track "${key}" has unknown mode ${JSON.stringify(mode)}`)
    if (!isXY(a) || !isXY(b)) err('map/layout.json', `track "${key}" has a malformed offset`)
    out.push({ id: key, move: t.move, from: t.from, to: t.to, routing: { mode, a, b } })
  }
  for (const key of Object.keys(src.layout.tracks ?? {})) {
    if (!keys.has(key)) err('map/layout.json', `routing hint for unknown track "${key}"`)
  }
  return out
}

function checkLines(src, tracks, stationIds, T, err) {
  const ids = new Set()
  for (const [i, l] of (src.lines ?? []).entries()) {
    const where = `map/lines.json[${i}]`
    if (typeof l.id !== 'string' || !SLUG.test(l.id)) err(where, `bad id ${JSON.stringify(l.id)}`)
    if (ids.has(l.id)) err(where, `duplicate line id "${l.id}"`)
    ids.add(l.id)
    if (typeof l.name !== 'string' || !l.name.trim()) err(where, 'missing name')
    if (!T.lineColor.includes(l.color)) err(where, `color=${JSON.stringify(l.color)} is not a map line color`)
    checkRoute(l, where, tracks, stationIds, err)
  }
  return (src.lines ?? []).map(({ id, name, color, start, moves }) => ({ id, name, color, start, moves }))
}

function checkRoute(r, where, tracks, stationIds, err) {
  if (!stationIds.has(r.start)) return err(where, `start -> unknown station "${r.start}"`)
  if (!Array.isArray(r.moves) || r.moves.length === 0) return err(where, 'needs at least one move')
  for (const id of r.moves) {
    if (!tracks.some((t) => t.move === id)) err(where, `move "${id}" is not on the map`)
  }
  const at = firstBreak(tracks, r.start, r.moves)
  if (at !== -1) err(where, `step ${at + 1} ("${r.moves[at]}") does not leave from where the previous step ends`)
}

function checkStats(src, tracks, err) {
  const out = {}
  for (const [id, s] of Object.entries(src.stats ?? {})) {
    if (!tracks.some((t) => t.move === id)) { err('map/stats.json', `stats for "${id}", which is not on the map`); continue }
    if (!isCount(s?.attempts) || !isCount(s?.successes) || s.successes > s.attempts) {
      err('map/stats.json', `"${id}" needs whole-number attempts >= successes >= 0`); continue
    }
    out[id] = { attempts: s.attempts, successes: s.successes }
  }
  return out
}

/**
 * @param src   parsed data/map/*.json
 * @param moves the validated move list
 * @param T     taxonomy: { position, zone, lineColor }
 */
export function validateMap(src, moves, T) {
  const errors = []
  const err = (where, msg) => { errors.push(`${where}: ${msg}`) }
  const moveById = new Map(moves.map((m) => [m.id, m]))
  const layout = src.layout ?? {}
  src = { ...src, layout }

  if (!Number.isFinite(layout.width) || !Number.isFinite(layout.height)) err('map/layout.json', 'needs numeric width and height')
  const bands = T.zone.map((zone) => {
    const b = layout.bands?.[zone]
    if (!isXY(b)) err('map/layout.json', `no row band for zone "${zone}"`)
    return { zone, y0: b?.[0] ?? 0, y1: b?.[1] ?? 0 }
  })

  const { stations, ids } = checkStations(src, moveById, T, err)
  const tracks = checkTracks(src, ids, moveById, err)
  const lines = checkLines(src, tracks, ids, T, err)
  const stats = checkStats(src, tracks, err)

  let exampleRoute = null
  if (src.exampleRoute) {
    const e = src.exampleRoute
    if (typeof e.name !== 'string' || !e.name.trim()) err('map/example-route.json', 'missing name')
    checkRoute(e, 'map/example-route.json', tracks, ids, err)
    exampleRoute = { name: e.name, start: e.start, moves: e.moves }
  }

  return { errors, map: { width: layout.width, height: layout.height, bands, stations, tracks, lines, stats, exampleRoute } }
}
