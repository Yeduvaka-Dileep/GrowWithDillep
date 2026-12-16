/** YouTube links, as people copy them (address bar, Share button, Shorts, live). */

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/
const YOUTUBE_HOST = /^(?:(?:www|m|music)\.)?youtube\.com$|^(?:www\.)?youtube-nocookie\.com$/

/** The 11-character video id, or `null` when the link is not one YouTube video. */
export function youtubeId(link: string): string | null {
  const text = link.trim()
  if (!text) return null
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  const [first, second] = url.pathname.split('/').filter(Boolean)
  let id: string | null | undefined = null
  if (/^(www\.)?youtu\.be$/.test(url.hostname)) id = first
  else if (YOUTUBE_HOST.test(url.hostname)) {
    if (first === 'watch') id = url.searchParams.get('v')
    else if (['embed', 'shorts', 'live', 'v'].includes(first ?? '')) id = second
  }
  return id && VIDEO_ID.test(id) ? id : null
}

/** The player address (YouTube's cookie-free host; no videos of other channels at the end). */
export const youtubeEmbedUrl = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`
