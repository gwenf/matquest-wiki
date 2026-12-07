export interface VideoInput {
  sources?: unknown
  videos?: unknown
}
export interface VideoSourceOut { id: string; name: string; handle: string; channelId: string; tier: string }
export interface VideoOut { youtubeId: string; title: string; channelId: string; kind: string; gi: string; verifiedOn: string }
export const MAX_VIDEOS_PER_MOVE: number
export const VIDEO_KINDS: readonly string[]
export const VIDEO_GI: readonly string[]
export const VIDEO_TIERS: readonly string[]
export function isYoutubeId(v: unknown): boolean
export function loadVideoSources(dir: string, opts?: { drafts?: boolean }): { sources: unknown; videos: Record<string, unknown>; draftMoves: number }
export function validateVideos(
  src: VideoInput,
  moveIds: Iterable<string>,
): { errors: string[]; byMove: Record<string, VideoOut[]>; sources: VideoSourceOut[] }
