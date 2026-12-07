export const VIDEO_KINDS = ['tutorial', 'breakdown', 'drill'] as const
export type VideoKind = (typeof VIDEO_KINDS)[number]

export const VIDEO_KIND_LABELS: Record<VideoKind, string> = {
  tutorial: 'Tutorial',
  breakdown: 'Breakdown',
  drill: 'Drill',
}

/** A link to a YouTube video. Only the id is stored; see `youtubeUrl`. */
export interface MoveVideo {
  youtubeId: string
  title: string
  channelId: string
  kind: VideoKind
  gi: 'gi' | 'no-gi' | 'both'
  verifiedOn: string
}

export interface VideoSource {
  id: string
  name: string
  handle: string
  channelId: string
  tier: 'preferred' | 'approved'
}
