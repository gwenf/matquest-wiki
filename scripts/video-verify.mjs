/**
 * Checks one YouTube video through the public oEmbed endpoint: it must exist
 * and belong to the expected channel handle. Development tooling only. Nothing
 * in the app, the build or the deploy workflow imports this.
 */
const OEMBED = 'https://www.youtube.com/oembed'

export const handleOf = (authorUrl) => {
  const m = /youtube\.com\/(@[^/?#]+)/i.exec(String(authorUrl ?? ''))
  return m ? decodeURIComponent(m[1]) : null
}

/** @returns {Promise<{ ok: boolean, reason?: string, title?: string, handle?: string | null }>} */
export async function verifyVideo(youtubeId, expectedHandle, fetchImpl = fetch) {
  const target = `https://www.youtube.com/watch?v=${youtubeId}`
  let res
  try {
    res = await fetchImpl(`${OEMBED}?url=${encodeURIComponent(target)}&format=json`)
  } catch (e) {
    return { ok: false, reason: `request failed: ${e.message}` }
  }
  if (res.status !== 200) return { ok: false, reason: `oEmbed returned ${res.status}` }
  const body = await res.json()
  const handle = handleOf(body.author_url)
  if (!handle || handle.toLowerCase() !== String(expectedHandle).toLowerCase()) {
    return { ok: false, reason: `channel is ${handle ?? body.author_url}, expected ${expectedHandle}`, title: body.title, handle }
  }
  return { ok: true, title: body.title, handle }
}
