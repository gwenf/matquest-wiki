#!/usr/bin/env node
/**
 * Merges hand-authored content from data/ into src/data/, validating as it goes.
 * Exits non-zero with a full list of problems rather than stopping at the first.
 *
 *   node scripts/build-data.mjs          write src/data/*.json
 *   node scripts/build-data.mjs --check  validate only
 *   node scripts/build-data.mjs --drafts validate live content plus *.draft.json; never writes
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isContentFile } from './content-files.mjs'
import { loadMapSources, validateMap } from './build-map.mjs'
import { loadMapDrafts, mergeMapDrafts } from './map-drafts.mjs'
import { loadVideoSources, validateVideos } from './build-videos.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DRAFTS = process.argv.includes('--drafts')
const CHECK_ONLY = DRAFTS || process.argv.includes('--check')
const wanted = (file) => (DRAFTS ? file.endsWith('.json') : isContentFile(file))

// Mirrors src/types/content.ts. Kept in sync by the TAXONOMY test.
const T = {
  moveType: ['position', 'control', 'sweep', 'pass', 'escape', 'submission', 'takedown', 'takedown-defense', 'transition', 'movement'],
  position: ['standing', 'clinch', 'turtle', 'front-headlock', 'closed-guard', 'open-guard', 'half-guard', 'butterfly-guard', 'de-la-riva-guard', 'spider-guard', 'lasso-guard', 'x-guard', 'leg-entanglement', 'side-control', 'scarf-hold', 'north-south', 'knee-on-belly', 'mount', 'back-control'],
  category: ['guard', 'passing', 'mount', 'side-control', 'back', 'takedowns', 'escapes', 'submissions'],
  difficulty: ['fundamental', 'intermediate', 'advanced'],
  giNoGi: ['gi', 'no-gi', 'both'],
  drillType: ['warm-up', 'solo-movement', 'rep', 'chain', 'flow', 'positional-sparring'],
  zone: ['standing', 'guard', 'top', 'submissions'],
  lineColor: ['blue', 'teal', 'violet'],
}

const errors = []
const err = (where, msg) => errors.push(`${where}: ${msg}`)

function loadDir(sub) {
  const dir = join(ROOT, 'data', sub)
  if (!existsSync(dir)) return []
  const out = []
  for (const file of readdirSync(dir).filter(wanted).sort()) {
    let parsed
    try {
      parsed = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    } catch (e) {
      err(`${sub}/${file}`, `invalid JSON — ${e.message}`)
      continue
    }
    if (!Array.isArray(parsed)) {
      err(`${sub}/${file}`, 'expected a top-level array')
      continue
    }
    parsed.forEach((item, i) => out.push({ item, where: `${sub}/${file}[${i}]` }))
  }
  return out
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

function checkCommon(o, where) {
  if (typeof o.id !== 'string' || !SLUG.test(o.id)) err(where, `bad id ${JSON.stringify(o.id)} — must be kebab-case slug`)
  if (typeof o.name !== 'string' || !o.name.trim()) err(where, 'missing name')
  if (typeof o.description !== 'string' || o.description.trim().length < 20) err(where, 'description missing or too short (<20 chars)')
  for (const [field, allowed] of [['position', T.position], ['category', T.category], ['difficulty', T.difficulty], ['giNoGi', T.giNoGi]]) {
    if (!allowed.includes(o[field])) err(where, `${field}=${JSON.stringify(o[field])} not in taxonomy`)
  }
  if (!Array.isArray(o.relatedMoves)) err(where, 'relatedMoves must be an array')
}

function strArray(o, field, where, { min = 0, minLen = 3 } = {}) {
  const v = o[field]
  if (!Array.isArray(v)) return err(where, `${field} must be an array`)
  if (v.length < min) err(where, `${field} needs at least ${min} entries, got ${v.length}`)
  v.forEach((s, i) => {
    if (typeof s !== 'string' || s.trim().length < minLen) err(where, `${field}[${i}] is empty or too short`)
  })
}

const rawMoves = loadDir('moves')
const rawDrills = loadDir('drills')

const moves = []
for (const { item, where } of rawMoves) {
  checkCommon(item, where)
  if (!T.moveType.includes(item.moveType)) err(where, `moveType=${JSON.stringify(item.moveType)} not in taxonomy`)
  strArray(item, 'aliases', where)
  strArray(item, 'keyDetails', where, { min: 2, minLen: 10 })
  strArray(item, 'commonMistakes', where, { min: 2, minLen: 10 })
  moves.push({ ...item, type: 'move' })
}

const drills = []
for (const { item, where } of rawDrills) {
  checkCommon(item, where)
  if (!T.drillType.includes(item.drillType)) err(where, `drillType=${JSON.stringify(item.drillType)} not in taxonomy`)
  if (typeof item.focusArea !== 'string' || !item.focusArea.trim()) err(where, 'missing focusArea')
  if (!Number.isInteger(item.durationMinutes) || item.durationMinutes < 1 || item.durationMinutes > 60) {
    err(where, `durationMinutes=${item.durationMinutes} out of range 1..60`)
  }
  strArray(item, 'steps', where, { min: 2, minLen: 10 })
  if (Array.isArray(item.relatedMoves) && item.relatedMoves.length === 0) err(where, 'a drill must reference at least one move')
  drills.push({ ...item, type: 'drill' })
}

// Duplicate ids, within and across types.
const seen = new Map()
for (const item of [...moves, ...drills]) {
  if (seen.has(item.id)) err(item.id, `duplicate id (also used by "${seen.get(item.id)}")`)
  else seen.set(item.id, item.name)
}

// Duplicate display names are almost always an accidental re-authoring.
const byName = new Map()
for (const item of [...moves, ...drills]) {
  const key = item.name.toLowerCase()
  if (byName.has(key)) err(item.id, `duplicate name "${item.name}" (also ${byName.get(key)})`)
  else byName.set(key, item.id)
}

// Cross-references must resolve to a MOVE, and must not be self-referential.
const moveIds = new Set(moves.map((m) => m.id))
for (const item of [...moves, ...drills]) {
  for (const ref of item.relatedMoves ?? []) {
    if (!moveIds.has(ref)) err(item.id, `relatedMoves -> "${ref}" does not resolve to a move`)
    if (ref === item.id) err(item.id, 'relatedMoves references itself')
  }
  if (new Set(item.relatedMoves ?? []).size !== (item.relatedMoves ?? []).length) {
    err(item.id, 'relatedMoves contains duplicates')
  }
}

// Coverage floors from the spec.
if (moves.length < 120) err('COVERAGE', `need >=120 moves, have ${moves.length}`)
if (drills.length < 40) err('COVERAGE', `need >=40 drills, have ${drills.length}`)
for (const c of T.category) {
  if (!moves.some((m) => m.category === c)) err('COVERAGE', `no moves in category "${c}"`)
}
for (const d of T.drillType) {
  if (!drills.some((x) => x.drillType === d)) err('COVERAGE', `no drills of type "${d}"`)
}

// Videos: links only, from the approved channels in data/videos/sources.json.
let videoSources = []
let videoCount = 0
try {
  const result = validateVideos(loadVideoSources(join(ROOT, 'data', 'videos'), { drafts: DRAFTS }), moveIds)
  errors.push(...result.errors)
  videoSources = result.sources
  for (const m of moves) {
    const list = result.byMove[m.id]
    if (list) { m.videos = list; videoCount += list.length }
  }
} catch (e) {
  err('videos', `invalid JSON — ${e.message}`)
}

// The transit map: stations, tracks and lines over the moves validated above.
let map = null
let draftInfo = null
try {
  let src = loadMapSources(join(ROOT, 'data', 'map'))
  if (DRAFTS) {
    draftInfo = mergeMapDrafts(src, loadMapDrafts(join(ROOT, 'data', 'map')))
    src = draftInfo.src
  }
  const result = validateMap(src, moves, T)
  errors.push(...result.errors)
  map = result.map
} catch (e) {
  err('map', `invalid JSON — ${e.message}`)
}

if (errors.length) {
  console.error(`\n✖ ${errors.length} content problem(s):\n`)
  for (const e of errors) console.error('  ' + e)
  console.error('')
  process.exit(1)
}

const sortByName = (a, b) => a.name.localeCompare(b.name)
moves.sort(sortByName)
drills.sort(sortByName)

if (!CHECK_ONLY) {
  const outDir = join(ROOT, 'src', 'data')
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'moves.json'), JSON.stringify(moves, null, 2) + '\n')
  writeFileSync(join(outDir, 'drills.json'), JSON.stringify(drills, null, 2) + '\n')
  writeFileSync(join(outDir, 'map.json'), JSON.stringify(map, null, 2) + '\n')
  writeFileSync(join(outDir, 'video-sources.json'), JSON.stringify(videoSources, null, 2) + '\n')
}

const tally = (arr, key) => Object.entries(arr.reduce((a, x) => ((a[x[key]] = (a[x[key]] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(' ')
console.log(`✔ ${moves.length} moves, ${drills.length} drills${CHECK_ONLY ? ' (check only)' : ' -> src/data/'}`)
console.log(`  categories   ${tally(moves, 'category')}`)
console.log(`  drill types  ${tally(drills, 'drillType')}`)
console.log(`  map          ${map.stations.length} stations, ${map.tracks.length} tracks, ${map.lines.length} lines`)
console.log(`  videos       ${videoCount} on ${moves.filter((m) => m.videos).length} moves, ${videoSources.length} channels`)
if (draftInfo) {
  const { counts, unplaced } = draftInfo
  console.log(`  drafts       ${counts.stations} stations, ${counts.tracks} tracks, ${counts.lines} lines included above; nothing written`)
  if (unplaced.length) console.log(`  not placed   ${unplaced.length} draft station(s) have no coordinates yet: ${unplaced.join(', ')}`)
}
