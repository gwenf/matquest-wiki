/**
 * Validates data/videos/: the approved channel list and the videos attached to
 * moves. Pure, like build-map.mjs: `validateVideos` takes parsed input and
 * returns `{ errors, byMove, sources }`. `loadVideoSources` reads the files.
 *
 * Videos are links only. The app stores an id and builds the URL itself; no
 * player, iframe or thumbnail is ever loaded.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const MAX_VIDEOS_PER_MOVE = 3
export const VIDEO_KINDS = ['tutorial', 'breakdown', 'drill']
export const VIDEO_GI = ['gi', 'no-gi', 'both']
export const VIDEO_TIERS = ['preferred', 'approved']
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/
const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/
const HANDLE = /^@[A-Za-z0-9._-]{3,30}$/
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

export const isYoutubeId = (v) => typeof v === 'string' && YOUTUBE_ID.test(v)

export function loadVideoSources(dir, { drafts = false } = {}) {
  const read = (file, fallback) => {
    const path = join(dir, file)
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback
  }
  const videos = read('videos.json', {})
  const draft = drafts ? read('videos.draft.json', {}) : {}
  const merged = { ...videos }
  for (const [move, list] of Object.entries(draft)) {
    merged[move] = Array.isArray(merged[move]) && Array.isArray(list) ? [...merged[move], ...list] : list
  }
  return { sources: read('sources.json', []), videos: merged, draftMoves: Object.keys(draft).length }
}

function checkSources(sources, err) {
  const ids = new Set()
  const channels = new Set()
  if (!Array.isArray(sources)) { err('videos/sources.json', 'expected a top-level array'); return [] }
  for (const [i, s] of sources.entries()) {
    const where = `videos/sources.json[${i}]`
    if (typeof s.id !== 'string' || !SLUG.test(s.id)) err(where, `bad id ${JSON.stringify(s.id)}`)
    if (ids.has(s.id)) err(where, `duplicate source id "${s.id}"`)
    ids.add(s.id)
    if (typeof s.name !== 'string' || !s.name.trim()) err(where, 'missing name')
    if (typeof s.handle !== 'string' || !HANDLE.test(s.handle)) err(where, `bad handle ${JSON.stringify(s.handle)}`)
    if (typeof s.channelId !== 'string' || !CHANNEL_ID.test(s.channelId)) err(where, `bad channelId ${JSON.stringify(s.channelId)}`)
    if (channels.has(s.channelId)) err(where, `duplicate channelId "${s.channelId}"`)
    channels.add(s.channelId)
    if (!VIDEO_TIERS.includes(s.tier)) err(where, `tier=${JSON.stringify(s.tier)} must be preferred or approved`)
  }
  return sources.map(({ id, name, handle, channelId, tier }) => ({ id, name, handle, channelId, tier }))
}

/**
 * @param src     { sources, videos } parsed from data/videos/
 * @param moveIds the ids of the validated moves
 */
export function validateVideos(src, moveIds) {
  const errors = []
  const err = (where, msg) => { errors.push(`${where}: ${msg}`) }
  const sources = checkSources(src.sources ?? [], err)
  const channelIds = new Set(sources.map((s) => s.channelId))
  const known = new Set(moveIds)
  const byMove = {}

  const videos = src.videos ?? {}
  if (typeof videos !== 'object' || Array.isArray(videos)) {
    err('videos/videos.json', 'expected an object keyed by move id')
    return { errors, byMove, sources }
  }
  for (const [move, list] of Object.entries(videos)) {
    const at = `videos[${move}]`
    if (!known.has(move)) err(at, `move "${move}" does not exist`)
    if (!Array.isArray(list)) { err(at, 'expected an array of videos'); continue }
    if (list.length > MAX_VIDEOS_PER_MOVE) err(at, `has ${list.length} videos; the limit is ${MAX_VIDEOS_PER_MOVE}`)
    const seen = new Set()
    const out = []
    for (const [i, v] of list.entries()) {
      const where = `${at}[${i}]`
      if (!isYoutubeId(v?.youtubeId)) { err(where, `youtubeId ${JSON.stringify(v?.youtubeId)} is not 11 valid characters`); continue }
      if (seen.has(v.youtubeId)) err(where, `duplicate video "${v.youtubeId}" on this move`)
      seen.add(v.youtubeId)
      if (!channelIds.has(v.channelId)) err(where, `channelId ${JSON.stringify(v.channelId)} is not in sources.json`)
      if (typeof v.title !== 'string' || !v.title.trim()) err(where, 'missing title')
      if (!VIDEO_KINDS.includes(v.kind)) err(where, `kind=${JSON.stringify(v.kind)} must be one of ${VIDEO_KINDS.join(', ')}`)
      if (!VIDEO_GI.includes(v.gi)) err(where, `gi=${JSON.stringify(v.gi)} must be one of ${VIDEO_GI.join(', ')}`)
      if (typeof v.verifiedOn !== 'string' || !DATE.test(v.verifiedOn)) err(where, 'verifiedOn must be a YYYY-MM-DD date')
      out.push({ youtubeId: v.youtubeId, title: v.title, channelId: v.channelId, kind: v.kind, gi: v.gi, verifiedOn: v.verifiedOn })
    }
    if (out.length) byMove[move] = out
  }
  return { errors, byMove, sources }
}
