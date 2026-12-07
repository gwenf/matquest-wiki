import type { VideoSource } from '@/types/video'

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/

export const isYoutubeId = (id: string): boolean => YOUTUBE_ID.test(id)

/** The watch URL for a stored video id, or null when the id is malformed. */
export function youtubeUrl(id: string): string | null {
  return isYoutubeId(id) ? `https://www.youtube.com/watch?v=${id}` : null
}

export function channelName(sources: readonly VideoSource[], channelId: string): string {
  return sources.find((s) => s.channelId === channelId)?.name ?? 'YouTube'
}
