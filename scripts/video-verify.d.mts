export function handleOf(authorUrl: unknown): string | null
export function verifyVideo(
  youtubeId: string,
  expectedHandle: string,
  fetchImpl?: (url: string) => Promise<Response>,
): Promise<{ ok: boolean; reason?: string; title?: string; handle?: string | null }>
