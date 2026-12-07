#!/usr/bin/env node
/**
 * Re-verifies every stored video through oEmbed and reports dead links,
 * channel mismatches and titles that have changed.
 *
 *   npm run videos:check             live videos
 *   npm run videos:check -- --drafts live videos plus videos.draft.json
 *
 * Run by hand only. It is never part of the app, the build or the deploy.
 */
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadVideoSources } from './build-videos.mjs'
import { verifyVideo } from './video-verify.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const { sources, videos } = loadVideoSources(join(ROOT, 'data', 'videos'), { drafts: process.argv.includes('--drafts') })
const handleByChannel = new Map(sources.map((s) => [s.channelId, s.handle]))

let checked = 0
const problems = []
for (const [move, list] of Object.entries(videos)) {
  for (const v of list) {
    checked++
    const handle = handleByChannel.get(v.channelId)
    if (!handle) { problems.push(`${move} ${v.youtubeId}: channel ${v.channelId} is not in sources.json`); continue }
    const result = await verifyVideo(v.youtubeId, handle)
    if (!result.ok) problems.push(`${move} ${v.youtubeId}: ${result.reason}`)
    else if (result.title !== v.title) problems.push(`${move} ${v.youtubeId}: title changed to ${JSON.stringify(result.title)}`)
    await new Promise((r) => setTimeout(r, 250))
  }
}

if (problems.length) {
  console.error(`\n✖ ${problems.length} of ${checked} video(s) need attention:\n`)
  for (const p of problems) console.error('  ' + p)
  process.exit(1)
}
console.log(`✔ ${checked} video(s) verified`)
