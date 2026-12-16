import { Box } from '@/components/ui'
import { youtubeEmbedUrl } from '@/lib/youtube'

export type YouTubePlayerProps = { videoId: string; title: string }

/** A YouTube video inside the page, 16:9 at any width (YouTube needs at least 200 px height). */
export function YouTubePlayer({ videoId, title }: YouTubePlayerProps) {
  return (
    <Box
      component="iframe"
      src={youtubeEmbedUrl(videoId)}
      title={title}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      // YouTube refuses to play when it cannot see which site embeds the video.
      referrerPolicy="strict-origin-when-cross-origin"
      sx={{
        display: 'block',
        width: '100%',
        aspectRatio: '16 / 9',
        minHeight: 200,
        border: 0,
        borderRadius: 2,
        bgcolor: 'common.black',
      }}
    />
  )
}
