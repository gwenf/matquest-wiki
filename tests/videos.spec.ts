import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadVideoSources, validateVideos } from '../scripts/build-videos.mjs'
import { handleOf, verifyVideo } from '../scripts/video-verify.mjs'
import { channelName, youtubeUrl } from '@/utils/video'
import type { VideoSource } from '@/types/video'
import movesJson from '@/data/moves.json'

const SOURCES: VideoSource[] = [
  { id: 'a-channel', name: 'A Channel', handle: '@AChannel', channelId: 'UCaaaaaaaaaaaaaaaaaaaaaa', tier: 'preferred' },
]
const video = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  youtubeId: 'abcDEF12_-x',
  title: 'Scissor sweep',
  channelId: 'UCaaaaaaaaaaaaaaaaaaaaaa',
  kind: 'tutorial',
  gi: 'gi',
  verifiedOn: '2026-12-06',
  ...over,
})
const errorsOf = (videos: unknown, sources: unknown = SOURCES): string =>
  validateVideos({ sources, videos }, ['scissor-sweep']).errors.join('\n')

describe('video validation', () => {
  it('accepts a valid video and attaches it to its move', () => {
    const { errors, byMove } = validateVideos({ sources: SOURCES, videos: { 'scissor-sweep': [video()] } }, ['scissor-sweep'])
    expect(errors).toEqual([])
    expect(byMove['scissor-sweep']).toHaveLength(1)
  })

  it('fails on an id that is not 11 valid characters', () => {
    for (const bad of ['short', 'abcDEF12_-xy', 'abcDEF12_ x', 'https://youtu.be/abcDEF12_-x', 42]) {
      expect(errorsOf({ 'scissor-sweep': [video({ youtubeId: bad })] })).toMatch(/not 11 valid characters/)
    }
  })

  it('fails on a channel that is not in sources.json', () => {
    expect(errorsOf({ 'scissor-sweep': [video({ channelId: 'UCbbbbbbbbbbbbbbbbbbbbbb' })] })).toMatch(/not in sources\.json/)
  })

  it('fails on more than three videos for a move', () => {
    const four = ['aaaaaaaaaa1', 'aaaaaaaaaa2', 'aaaaaaaaaa3', 'aaaaaaaaaa4'].map((youtubeId) => video({ youtubeId }))
    expect(errorsOf({ 'scissor-sweep': four })).toMatch(/has 4 videos; the limit is 3/)
    expect(errorsOf({ 'scissor-sweep': four.slice(0, 3) })).toBe('')
  })

  it('fails on a duplicate video on the same move', () => {
    expect(errorsOf({ 'scissor-sweep': [video(), video()] })).toMatch(/duplicate video "abcDEF12_-x"/)
  })

  it('fails on an unknown move, kind, gi value or date', () => {
    expect(errorsOf({ 'flying-gogoplata': [video()] })).toMatch(/move "flying-gogoplata" does not exist/)
    expect(errorsOf({ 'scissor-sweep': [video({ kind: 'highlight' })] })).toMatch(/kind="highlight"/)
    expect(errorsOf({ 'scissor-sweep': [video({ gi: 'nogi' })] })).toMatch(/gi="nogi"/)
    expect(errorsOf({ 'scissor-sweep': [video({ verifiedOn: 'today' })] })).toMatch(/YYYY-MM-DD/)
  })

  it('fails on a malformed channel list', () => {
    expect(errorsOf({}, [{ ...SOURCES[0], tier: 'maybe' }])).toMatch(/tier="maybe"/)
    expect(errorsOf({}, [{ ...SOURCES[0], channelId: 'nope' }])).toMatch(/bad channelId/)
    expect(errorsOf({}, [SOURCES[0], SOURCES[0]])).toMatch(/duplicate source id/)
  })

  it('validates the real data/videos files', () => {
    const src = loadVideoSources(join(__dirname, '..', 'data', 'videos'), { drafts: true })
    expect(validateVideos(src, movesJson.map((m) => m.id)).errors).toEqual([])
  })
})

describe('youtubeUrl', () => {
  it('builds a watch URL from an id', () => {
    expect(youtubeUrl('abcDEF12_-x')).toBe('https://www.youtube.com/watch?v=abcDEF12_-x')
  })

  it('returns null for anything that is not a video id', () => {
    for (const bad of ['', 'short', 'abcDEF12_-x&list=1', 'javascript:alert(1)']) expect(youtubeUrl(bad)).toBeNull()
  })

  it('names the channel, falling back to YouTube', () => {
    expect(channelName(SOURCES, 'UCaaaaaaaaaaaaaaaaaaaaaa')).toBe('A Channel')
    expect(channelName(SOURCES, 'UCzzzzzzzzzzzzzzzzzzzzzz')).toBe('YouTube')
  })
})

describe('oEmbed verification', () => {
  const reply = (status: number, body: unknown = {}) => async (): Promise<Response> => new Response(JSON.stringify(body), { status })

  it('reads the handle from an author URL', () => {
    expect(handleOf('https://www.youtube.com/@BJJ.Fanatics')).toBe('@BJJ.Fanatics')
    expect(handleOf('https://www.youtube.com/channel/UCx')).toBeNull()
  })

  it('accepts a video from the expected channel, ignoring case', async () => {
    const res = await verifyVideo('abcDEF12_-x', '@achannel', reply(200, { title: 'T', author_url: 'https://www.youtube.com/@AChannel' }))
    expect(res).toMatchObject({ ok: true, title: 'T' })
  })

  it('rejects a dead link and a channel mismatch', async () => {
    expect((await verifyVideo('abcDEF12_-x', '@AChannel', reply(404))).reason).toMatch(/404/)
    const wrong = await verifyVideo('abcDEF12_-x', '@AChannel', reply(200, { title: 'T', author_url: 'https://www.youtube.com/@Reuploader' }))
    expect(wrong).toMatchObject({ ok: false })
    expect(wrong.reason).toMatch(/@Reuploader, expected @AChannel/)
  })
})
