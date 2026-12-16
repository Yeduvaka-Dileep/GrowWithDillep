import { useController } from 'react-hook-form'

import { YouTubePlayer } from '@/components/media'
import { AppText, Box, Stack } from '@/components/ui'
import { FormTextField } from '@/components/ui/form'
import { youtubeId } from '@/lib/youtube'

import { LessonFileField, type LessonFileFieldProps } from './LessonFileField'

/**
 * A video lesson: either a YouTube link (shown as a player here and on the lesson page) or an
 * uploaded file. Choosing one hides the other.
 */
export function LessonVideoField({ control, base, label }: LessonFileFieldProps) {
  const { field: file } = useController({ control, name: `${base}.file` })
  const { field: link } = useController({ control, name: `${base}.youtubeUrl` })
  const videoId = youtubeId(link.value)
  if (file.value) return <LessonFileField control={control} base={base} label={label} />
  return (
    <Stack spacing={1.5}>
      <FormTextField
        control={control}
        name={`${base}.youtubeUrl`}
        label="YouTube link"
        type="url"
        size="small"
        placeholder="https://www.youtube.com/watch?v=…"
        helperText="The video plays inside the lesson. Use a public or unlisted video."
      />
      {videoId ? (
        <Box sx={{ maxWidth: 420 }}>
          <YouTubePlayer videoId={videoId} title={`Preview of ${label}`} />
        </Box>
      ) : null}
      {link.value.trim() ? null : (
        <>
          <AppText variant="body2" color="text.secondary">
            or upload the video file
          </AppText>
          <LessonFileField control={control} base={base} label={label} />
        </>
      )}
    </Stack>
  )
}
